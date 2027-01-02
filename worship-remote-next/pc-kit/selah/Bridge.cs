using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;

namespace SelahRemote
{
    // 화면 없이 반주기와 이야기한다. 한 줄에 하나씩 JSON 을 받고 JSON 으로 답한다 (약속은 GUIDE.md)
    public class Bridge
    {
        readonly IRadio radio; readonly Player p; readonly TextWriter o; readonly object say = new object();
        readonly JavaScriptSerializer js = new JavaScriptSerializer { MaxJsonLength = 1 << 24 };
        SongBook book; string last = ""; bool looking, getting;
        static string UnitFile { get { return Path.Combine(SongStore.Dir, "unit.txt"); } }

        static readonly Dictionary<string, KeyValuePair<string, byte[]>> Keys = new Dictionary<string, KeyValuePair<string, byte[]>>();
        static void K(string id, string name, byte[] d) { Keys[id] = new KeyValuePair<string, byte[]>(name, d); }
        static Bridge()
        {
            K("start", "시작", Proto.Text(Proto.Start)); K("stop", "정지", Proto.Text(Proto.Stop)); K("pause", "일시정지", Proto.Text(Proto.Pause));
            K("keyUp", "음정 올리기", Proto.Text(Proto.KeyUp)); K("keyDown", "음정 내리기", Proto.Text(Proto.KeyDown)); K("keyOrg", "원래 음정", Proto.Text(Proto.KeyOrg));
            K("tempoUp", "빠르게", Proto.Text(Proto.TempoUp)); K("tempoDown", "느리게", Proto.Text(Proto.TempoDown)); K("tempoOrg", "원래 템포", Proto.Text(Proto.TempoOrg));
            K("verse1", "1절로", Proto.Key(Proto.FirstVerse, 0)); K("verseNext", "다음 절", Proto.Key(Proto.NextVerse, 0));
            K("back", "뒤로 건너뛰기", Proto.Key(Proto.Back, 0)); K("beatBack", "한 박 뒤로", Proto.Key(Proto.BeatBack, 0)); K("beatNext", "한 박 앞으로", Proto.Key(Proto.BeatNext, 0)); K("next", "앞으로 건너뛰기", Proto.Key(Proto.Next, 0));
            K("repVerse", "절 반복", Proto.Text(Proto.RepeatVerse)); K("repChorus", "후렴 반복", Proto.Text(Proto.RepeatChorus)); K("repSong", "한 곡 반복", Proto.Text(Proto.RepeatSong)); K("repOff", "반복 풀기", Proto.Text(Proto.RepeatOff));
            K("interAll", "전간주 연주", Proto.Key(Proto.Interlude, 0)); K("introShort", "전주 짧게", Proto.Key(Proto.Interlude, 1)); K("interShort", "간주 짧게", Proto.Key(Proto.Interlude, 2)); K("bothShort", "전간주 짧게", Proto.Key(Proto.Interlude, 3));
            K("worship", "예배찬송", Proto.Text(Proto.Worship)); K("invite1", "인도찬송 1", Proto.Text(Proto.Invite1)); K("invite2", "인도찬송 2", Proto.Text(Proto.Invite2));
            K("lord", "주기도문", Proto.Text(Proto.Lord)); K("creed", "사도신경", Proto.Text(Proto.Creed));
        }

        public Bridge(IRadio r, TextWriter w) { radio = r; o = w; p = new Player(r); book = SongStore.Saved(); p.Changed += State; }
        public Player Player { get { return p; } }

        static Dictionary<string, object> D(params object[] a) { var d = new Dictionary<string, object>(); for (int i = 0; i < a.Length; i += 2) d[(string)a[i]] = a[i + 1]; return d; }
        void Put(Dictionary<string, object> d) { var s = js.Serialize(d); lock (say) { try { o.Write(s + "\n"); o.Flush(); } catch (IOException) { } catch (ObjectDisposedException) { } } }

        static string Word(Link s)
        {
            switch (s)
            {
                case Link.Ready: return "ready"; case Link.Silent: return "silent"; case Link.Other: return "other"; case Link.Failed: return "failed";
                case Link.Connecting: case Link.Waiting: return "connecting"; default: return "off";
            }
        }
        Dictionary<string, object> Now()
        {
            return D("state", Word(p.State), "can", p.CanSend, "unit", p.Unit == null ? "" : p.Unit.Name, "version", p.Firmware, "readings", p.Readings,
                "error", p.State == Link.Failed && p.LastError != 0 ? Words.Error(p.LastError) : "", "songs", book == null ? 0 : book.All.Count);
        }
        // 바뀐 것이 있을 때만 알린다
        void State() { var d = Now(); d["ev"] = "state"; var s = js.Serialize(d); lock (say) { if (s == last) return; last = s; } Put(d); }

        public void Run(TextReader r)
        {
            Put(D("ev", "hello", "v", 1)); State();
            string line;
            while ((line = r.ReadLine()) != null)
            {
                if (line.Trim() == "") continue;
                object id = null;
                try
                {
                    var q = js.DeserializeObject(line) as Dictionary<string, object>; if (q == null) throw new FormatException("알 수 없는 명령");
                    q.TryGetValue("id", out id); Handle(id, q);
                }
                catch (Exception e) { No(id, e is FormatException ? e.Message : "처리하지 못함: " + e.Message); }
            }
            p.Disconnect(); Thread.Sleep(100);
        }
        void Yes(object id, params object[] more) { var d = D(more); d["id"] = id; d["ok"] = true; Put(d); }
        void No(object id, string why) { Put(D("id", id, "ok", false, "error", why)); }

        static string Str(Dictionary<string, object> q, string k) { object v; return q.TryGetValue(k, out v) && v != null ? Convert.ToString(v, CultureInfo.InvariantCulture) : ""; }
        static int Num(Dictionary<string, object> q, string k) { int n; return int.TryParse(Str(q, k), NumberStyles.None, CultureInfo.InvariantCulture, out n) ? n : 0; }
        static Book? Kind(string s) { return s == "new" ? Book.New : s == "old" ? Book.Old : s == "gospel" ? Book.Gospel : (Book?)null; }
        static string Kind(Book b) { return b == Book.New ? "new" : b == Book.Old ? "old" : "gospel"; }
        static Dictionary<string, object> One(Song s) { return D("wire", s.Wire, "book", Kind(s.Book), "no", s.Number, "name", Numbers.Name(s.Book, s.Number), "title", s.Title ?? "", "line", s.Line ?? ""); }

        // 보낼 번호. 책과 번호로 주거나 곡 찾기에서 받은 wire 로 준다
        static int Wire(Dictionary<string, object> q)
        {
            int w = Num(q, "wire"); Book b; int n;
            if (w == 0) { var k = Kind(Str(q, "book")); if (!k.HasValue) throw new FormatException("책을 알 수 없음"); w = Numbers.Wire(k.Value, Num(q, "no")); }
            if (w == 0 || !Numbers.Read(w, out b, out n)) throw new FormatException("없는 번호");
            return w;
        }
        static string Called(int w) { Book b; int n; return Numbers.Read(w, out b, out n) ? Numbers.Name(b, n) : w.ToString(CultureInfo.InvariantCulture); }
        void Send(object id, byte[] d, string what, params object[] more) { if (p.Send(d, what)) { var r = new List<object> { "did", what }; r.AddRange(more); Yes(id, r.ToArray()); } else No(id, "반주기와 연결되어 있지 않음"); }

        void Handle(object id, Dictionary<string, object> q)
        {
            switch (Str(q, "c"))
            {
                case "state": { var d = Now(); d["id"] = id; d["ok"] = true; Put(d); break; }
                case "connect": Connect(id, Str(q, "addr")); break;
                case "disconnect": p.Disconnect(); Yes(id); break;
                case "units": Units(id, l => { var a = new List<object>(); foreach (var d in l) a.Add(D("addr", d.Addr.ToString("X12", CultureInfo.InvariantCulture), "name", d.Name, "paired", d.Paired, "likely", Rank(d) > 0)); Yes(id, "units", a); }); break;
                case "do": { KeyValuePair<string, byte[]> k; if (!Keys.TryGetValue(Str(q, "k"), out k)) throw new FormatException("없는 단추"); Send(id, k.Value, k.Key); break; }
                case "pick": { int w = Wire(q); Send(id, Proto.Pick(w), "선곡 " + Called(w), "wire", w, "title", book == null || book.Get(w) == null ? "" : book.Get(w).Title); break; }
                case "reserve": { int w = Wire(q); Send(id, Proto.Reserve(w), "예약 " + Called(w), "wire", w); break; }
                case "first": { int w = Wire(q); Send(id, Proto.ReserveFirst(w), "우선예약 " + Called(w), "wire", w); break; }
                case "reading": { int n = Num(q, "no"); if (n < 1 || n > p.Readings) throw new FormatException("없는 교독문 번호"); Send(id, Proto.Reading(n), "교독문 " + n); break; }
                case "find":
                    {
                        int max = Num(q, "max"); if (max < 1 || max > 500) max = 50; var l = new List<object>();
                        foreach (var s in SongBook.Find(book, Str(q, "q"), Kind(Str(q, "book")), max)) l.Add(One(s)); Yes(id, "songs", l); break;
                    }
                case "list":
                    {
                        int from = Num(q, "from"), max = Num(q, "max"); if (max < 1 || max > 1000) max = 400; var l = new List<object>();
                        for (int i = from; book != null && i < book.All.Count && l.Count < max; i++) { var s = book.All[i]; l.Add(new object[] { s.Wire, Kind(s.Book), s.Number, s.Title ?? "", s.Line ?? "" }); }
                        Yes(id, "n", book == null ? 0 : book.All.Count, "list", l); break;
                    }
                case "songs": GetSongs(id); break;
                case "log": Yes(id, "text", Words.Report("예배준비도우미 부품 1", p)); break;
                default: throw new FormatException("알 수 없는 명령");
            }
        }

        static int Rank(Dev d) { var n = d.Name.ToLowerInvariant(); return n.StartsWith("elf", StringComparison.Ordinal) ? 2 : n.Contains("selah") || n.Contains("sela") || n.Contains("셀라") || n.Contains("s202") || n.Contains("s-202") ? 1 : 0; }

        // 주변 기기 찾기. 10초쯤 걸려서 다른 명령을 막지 않게 따로 돈다
        void Units(object id, Action<List<Dev>> then)
        {
            lock (say) { if (looking) { No(id, "이미 찾는 중"); return; } looking = true; }
            new Thread(() =>
            {
                try
                {
                    if (radio.LocalName == null) { No(id, "이 컴퓨터에 블루투스가 없음"); return; }
                    var l = radio.Find(true); l.Sort((a, b) => Rank(a) != Rank(b) ? Rank(b) - Rank(a) : string.Compare(a.Name, b.Name, StringComparison.Ordinal)); then(l);
                }
                catch (BtException e) { No(id, Words.Error(e.Code)); }
                catch (Exception e) { No(id, "찾지 못함: " + e.Message); }
                finally { lock (say) looking = false; }
            }) { IsBackground = true }.Start();
        }

        // addr 가 없으면 전에 쓰던 반주기, 그것도 없으면 셀라로 보이는 기기가 하나일 때만 연결한다
        void Connect(object id, string addr)
        {
            ulong a; Dev old = Saved();
            if (addr == "" && old != null) { Use(id, old); return; }
            if (addr != "" && !ulong.TryParse(addr, NumberStyles.HexNumber, CultureInfo.InvariantCulture, out a)) throw new FormatException("주소가 이상함");
            if (addr != "" && old != null && old.Addr == ulong.Parse(addr, NumberStyles.HexNumber, CultureInfo.InvariantCulture)) { Use(id, old); return; }
            Units(id, l =>
            {
                Dev d = addr != "" ? l.Find(x => x.Addr.ToString("X12", CultureInfo.InvariantCulture) == addr.ToUpperInvariant())
                    : l.Count > 0 && Rank(l[0]) > 0 && (l.Count == 1 || Rank(l[1]) < Rank(l[0])) ? l[0] : null;
                if (d == null) No(id, "반주기를 찾지 못함"); else { Use(id, d); }
            });
        }
        void Use(object id, Dev d)
        {
            try { Directory.CreateDirectory(SongStore.Dir); File.WriteAllLines(UnitFile, new[] { d.Addr.ToString(CultureInfo.InvariantCulture), d.Name }, new UTF8Encoding(false)); } catch (Exception) { }
            Yes(id, "unit", d.Name); p.Connect(d);
        }
        static Dev Saved() { try { var s = File.ReadAllLines(UnitFile); return new Dev { Addr = ulong.Parse(s[0], CultureInfo.InvariantCulture), Name = s[1] }; } catch (Exception) { return null; } }

        void GetSongs(object id)
        {
            lock (say) { if (getting) { No(id, "이미 받는 중"); return; } getting = true; }
            new Thread(() =>
            {
                try { book = SongStore.Download(kb => { }); Yes(id, "count", book.All.Count); State(); }
                catch (Exception e) { No(id, "곡 목록을 받지 못함: " + e.Message); }
                finally { lock (say) getting = false; }
            }) { IsBackground = true }.Start();
        }
    }

    static class Program
    {
        static int Main()
        {
#if TEST
            IRadio r = new FakeRadio();
#else
            if (!Native.LayoutOk()) return 2;
            IRadio r = new WinRadio();
#endif
            var u = new UTF8Encoding(false);
            new Bridge(r, new StreamWriter(Console.OpenStandardOutput(), u)).Run(new StreamReader(Console.OpenStandardInput(), u));
            return 0;
        }
    }
}
