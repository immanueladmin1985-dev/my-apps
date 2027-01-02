using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;
using System.Threading;

namespace SelahRemote
{
    public class Dev { public ulong Addr; public string Name; public bool Paired; public bool Connected; }
    public class BtException : Exception { public int Code; public BtException(string what, int code) : base(what) { Code = code; } }
    public interface ILink { ulong Remote { get; } int Recv(byte[] buf); void Send(byte[] buf, int n); void Close(); }
    public interface IRadio { string LocalName { get; } List<Dev> Find(bool inquiry); ILink Connect(Dev d); }

    // 셀라 S-202가 알아듣는 신호
    public static class Proto
    {
        public static readonly Guid Spp = new Guid("00001101-0000-1000-8000-00805F9B34FB");
        public const string Hello = "VERSIONREQ", Start = "SONGSTART\n", Stop = "SONGSTOP\n", Pause = "SNGPAUSE\n",
            KeyUp = "SNGKEYUP\n", KeyDown = "SNGKEYDN\n", KeyOrg = "SNGORGKEY\n", TempoUp = "SNGTEMPOUP\n", TempoDown = "SNGTEMPODN\n", TempoOrg = "SNGORGTEMPO\n",
            RepeatVerse = "RPTJEL\n", RepeatChorus = "RPTREF\n", RepeatSong = "RPTONE\n", RepeatOff = "RPTCNL\n",
            Worship = "SNGSERVICE\n", Invite1 = "SNGINDSERV1\n", Invite2 = "SNGINDSERV2\n", Lord = "LORDPCURR", Creed = "SYMBOCURR";

        public static byte[] Text(string s) { return Encoding.ASCII.GetBytes(s); }
        public static byte[] Song(string word, int wire) { return Text(word + wire.ToString("000000", CultureInfo.InvariantCulture) + "\n"); }
        public static byte[] Pick(int wire) { return Song("SONGCURR", wire); }
        public static byte[] Reserve(int wire) { return Song("RESVSONG", wire); }
        public static byte[] ReserveFirst(int wire) { return Song("FIRSTSONG", wire); }
        public static byte[] Reading(int number) { return Text("VERSCCURR" + (number - 1).ToString("000", CultureInfo.InvariantCulture)); }

        // "RMTCMD" 뒤에 네 바이트 숫자 셋
        public static byte[] Key(int id, int value)
        {
            var b = new byte[18]; Array.Copy(Text("RMTCMD"), b, 6); Put(b, 6, id); Put(b, 10, value); return b;
        }
        static void Put(byte[] b, int at, int v) { b[at] = (byte)(v >> 24); b[at + 1] = (byte)(v >> 16); b[at + 2] = (byte)(v >> 8); b[at + 3] = (byte)v; }
        public const int Back = 1, BeatBack = 2, BeatNext = 4, Next = 5, NextVerse = 0x19, FirstVerse = 0x219, Interlude = 0x437;
    }

    public enum Book { New, Old, Gospel }

    // 책에 적힌 번호와 반주기에 보내는 번호
    public static class Numbers
    {
        static readonly int[,] Gospel = {
            { 1001, 5800, 70000 }, { 7801, 8000, 70000 }, { 8921, 8928, 70000 }, { 8941, 8943, 70000 }, { 8951, 8954, 70000 }, { 8961, 8965, 70000 },
            { 8001, 8009, 160000 }, { 8101, 8139, 160000 }, { 8151, 8164, 160000 }, { 8301, 8364, 160000 } };

        public static int Wire(Book b, int n)          // 없는 번호면 0
        {
            if (b == Book.New) return n >= 1 && n <= 645 ? 79000 + n : 0;
            if (b == Book.Old) return n >= 1 && n <= 558 ? 70000 + n : 0;
            for (int i = 0; i < Gospel.GetLength(0); i++) if (n >= Gospel[i, 0] && n <= Gospel[i, 1]) return n + Gospel[i, 2];
            return 0;
        }
        public static bool Read(int wire, out Book b, out int n)
        {
            b = Book.New; n = wire - 79000; if (Wire(b, n) == wire) return true;
            b = Book.Old; n = wire - 70000; if (Wire(b, n) == wire) return true;
            b = Book.Gospel; if (n > 0 && Wire(b, n) == wire) return true;
            n = wire - 160000; return n > 0 && Wire(b, n) == wire;
        }
        public static string Name(Book b, int n) { return b == Book.New ? "새찬송가 " + n + "장" : b == Book.Old ? "통일찬송가 " + n + "장" : "복음성가 " + n + "번"; }
    }

    public class Entry { public DateTime At; public bool Out; public byte[] Data; public string Note; }

    public enum Link { Off, Connecting, Waiting, Ready, Silent, Other, Failed }

    // 연결을 지키고, 신호를 차례로 보내고, 오는 것을 모두 적는다
    public class Player
    {
        readonly IRadio radio; readonly object gate = new object(); readonly List<Entry> log = new List<Entry>(); readonly Queue<KeyValuePair<byte[], string>> queue = new Queue<KeyValuePair<byte[], string>>();
        readonly AutoResetEvent wake = new AutoResetEvent(false);
        ILink link; Dev unit; bool want; int turn; string head = "";
        public volatile Link State = Link.Off;
        public string Firmware = ""; public int ReadingKind = -1; public int LastError; public volatile int Unknown, Received;
        public event Action Changed; public event Action<byte[]> Came;
        public int GapMs = 20, HelloMs = 1500, RetryMs = 5000;

        public Player(IRadio r) { radio = r; new Thread(Sender) { IsBackground = true }.Start(); }
        public Dev Unit { get { return unit; } }
        public bool CanSend { get { return State == Link.Ready || State == Link.Silent; } }
        // 교독문: 새찬송가 137개, 나머지 76개
        public int Readings { get { return ReadingKind == 1 ? 137 : ReadingKind == 0 || ReadingKind == 2 ? 76 : 137; } }

        public void Connect(Dev d)
        {
            Disconnect(); int me; lock (gate) { unit = d; want = true; me = ++turn; }
            new Thread(() => Keep(d, me)) { IsBackground = true }.Start();
        }
        public void Disconnect()
        {
            ILink l; lock (gate) { want = false; turn++; l = link; link = null; queue.Clear(); }
            if (l != null) { l.Close(); Note("연결을 끊음"); }
            Set(Link.Off);
        }
        bool Mine(int me) { lock (gate) return want && turn == me; }
        void Set(Link s) { State = s; Tell(); }
        void Tell() { var h = Changed; if (h != null) h(); }

        void Keep(Dev d, int me)
        {
            bool first = true;
            while (Mine(me))
            {
                if (first || State != Link.Failed) Set(Link.Connecting);
                ILink l;
                try { l = radio.Connect(d); }
                catch (BtException e)
                {
                    if (!Mine(me)) return;
                    if (first || LastError != e.Code) Note("연결하지 못함: " + Words.Error(e.Code));
                    LastError = e.Code; first = false; Set(Link.Failed); Nap(me, RetryMs); continue;
                }
                lock (gate) { if (!want || turn != me) { l.Close(); return; } link = l; queue.Clear(); head = ""; }
                first = false; Firmware = ""; ReadingKind = -1; Note("연결됨: " + d.Name); Set(Link.Waiting);
                var greet = new Thread(() => Greet(l)) { IsBackground = true }; greet.Start();
                Pump(l); l.Close();
                lock (gate) { if (link == l) link = null; queue.Clear(); }
                if (!Mine(me)) return;
                if (State == Link.Other) { lock (gate) want = false; Tell(); return; }
                Note("연결이 끊김"); LastError = 0; Set(Link.Failed); Nap(me, Math.Min(RetryMs, 2000));
            }
        }
        void Nap(int me, int ms) { for (int t = 0; t < ms && Mine(me); t += 50) Thread.Sleep(50); }

        void Greet(ILink l)
        {
            for (int i = 0; i < 5; i++)
            {
                lock (gate) if (link != l || State != Link.Waiting && State != Link.Silent) return;
                Push(Proto.Text(Proto.Hello), "인사");
                for (int t = 0; t < HelloMs; t += 50) { Thread.Sleep(50); if (State == Link.Ready || State == Link.Other) return; }
                if (i == 2 && State == Link.Waiting) { Note("반주기가 인사에 답하지 않음"); Set(Link.Silent); }
            }
        }

        void Pump(ILink l)
        {
            var buf = new byte[4096];
            while (true)
            {
                int n; try { n = l.Recv(buf); } catch (BtException) { return; }
                if (n <= 0) return;
                var d = new byte[n]; Array.Copy(buf, d, n); Received++;
                Add(new Entry { Data = d }); Parse(d);
                var h = Came; if (h != null) h(d);
                if (State == Link.Other) return;
                Tell();
            }
        }

        void Parse(byte[] d)
        {
            string s = head + Encoding.ASCII.GetString(d).Replace("\0", "").Replace("\r", "").Replace("\n", ""); head = "";
            if (s == "") return;
            const string m = "MACHVERS";
            if (s.Length < 11 && m.StartsWith(s.Substring(0, Math.Min(8, s.Length)), StringComparison.Ordinal)) { head = s; return; }
            if (!s.StartsWith(m, StringComparison.Ordinal)) { Unknown++; return; }
            if (s.Substring(8, 3) != "202") { Note("S-202가 아닌 반주기: " + s); Set(Link.Other); return; }
            string rest = s.Substring(11).Trim();
            if (rest != "" && char.IsDigit(rest[0])) { ReadingKind = rest[0] - '0'; rest = rest.Substring(1).Trim(); }
            if (rest != "" || Firmware == "") Firmware = rest;
            State = Link.Ready;
        }

        public bool Send(byte[] data, string what) { if (!CanSend) return false; Push(data, what); return true; }
        void Push(byte[] data, string what) { lock (gate) queue.Enqueue(new KeyValuePair<byte[], string>(data, what)); wake.Set(); }

        void Sender()
        {
            while (true)
            {
                KeyValuePair<byte[], string> q; ILink l;
                while (true)
                {
                    lock (gate) { l = link; if (queue.Count > 0 && l != null) { q = queue.Dequeue(); break; } queue.Clear(); }
                    wake.WaitOne();
                }
                try { Add(new Entry { Out = true, Data = q.Key, Note = q.Value }); l.Send(q.Key, q.Key.Length); }
                catch (BtException) { Note("보내지 못함: " + q.Value); l.Close(); }
                Thread.Sleep(GapMs);
            }
        }

        public void Note(string s) { Add(new Entry { Note = s }); }
        void Add(Entry e) { e.At = DateTime.Now; lock (gate) { log.Add(e); if (log.Count > 20000) log.RemoveRange(0, 5000); } }
        public List<Entry> Log { get { lock (gate) return new List<Entry>(log); } }
    }

    public static class Words
    {
        public static string Error(int code)
        {
            string s;
            switch (code)
            {
                case 10047: case 10050: case 10043: s = "블루투스를 쓸 수 없음"; break;
                case 10013: s = "등록이 거절됨"; break;
                case 10048: s = "다른 기기가 쓰는 중"; break;
                case 10049: case 10061: case 10060: case 10064: case 10065: case 10051: s = "응답이 없거나 거절함"; break;
                default: s = "연결 오류"; break;
            }
            return s + " (" + code + ")";
        }
        public static string Hex(byte[] d) { var sb = new StringBuilder(); foreach (var b in d) { if (sb.Length > 0) sb.Append(' '); sb.Append(b.ToString("X2")); } return sb.ToString(); }
        public static string Ascii(byte[] d) { var sb = new StringBuilder(); foreach (var b in d) sb.Append(b >= 32 && b < 127 ? (char)b : '.'); return sb.ToString(); }
        public static string Report(string version, Player p)
        {
            var c = CultureInfo.InvariantCulture; var sb = new StringBuilder();
            sb.AppendLine("셀라 리모컨 신호 기록");
            sb.AppendLine("프로그램 " + version + ", " + DateTime.Now.ToString("yyyy-MM-dd HH:mm", c) + ", " + Environment.OSVersion.VersionString + (Environment.Is64BitOperatingSystem ? " 64비트" : " 32비트"));
            sb.AppendLine("기기: " + (p.Unit == null ? "없음" : p.Unit.Name) + ", 반주기 판 " + (p.Firmware == "" ? "모름" : p.Firmware) + ", 교독문 종류 " + p.ReadingKind);
            sb.AppendLine("받은 신호 " + p.Received + "개, 그 가운데 모르는 신호 " + p.Unknown + "개");
            sb.AppendLine();
            foreach (var e in p.Log)
            {
                sb.Append(e.At.ToString("HH:mm:ss.fff", c)).Append("  ");
                if (e.Data == null) sb.AppendLine("* " + e.Note);
                else sb.AppendLine((e.Out ? "보냄  " + e.Note : "받음") + "  " + Hex(e.Data) + "  |" + Ascii(e.Data) + "|");
            }
            return sb.ToString();
        }
    }
}
