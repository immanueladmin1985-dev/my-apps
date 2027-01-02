// 시험용 가짜 반주기 (TEST 로 만들 때만 들어감)
using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using System.Threading;

namespace SelahRemote
{
    class FakeLink : ILink
    {
        readonly Queue<byte[]> back = new Queue<byte[]>(); bool shut;
        public ulong Remote { get { return 7; } }
        static readonly string Got = Environment.GetEnvironmentVariable("GOT");
        public int Recv(byte[] b) { lock (back) { while (back.Count == 0 && !shut) Monitor.Wait(back); if (shut) return 0; var d = back.Dequeue(); Array.Copy(d, b, d.Length); return d.Length; } }
        public void Send(byte[] b, int n)
        {
            var s = Encoding.ASCII.GetString(b, 0, n); File.AppendAllText(Got, BitConverter.ToString(b, 0, n) + "\n");
            lock (back)
            {
                if (s == "VERSIONREQ") back.Enqueue(Encoding.ASCII.GetBytes("MACHVERS202 \0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\01\001.29s\0\0\0\0"));
                if (s == "SNGORGKEY\n") shut = true;
                if (s == "RPTONE\n") System.Diagnostics.Process.GetCurrentProcess().Kill();
                Monitor.PulseAll(back);
            }
        }
        public void Close() { lock (back) { shut = true; Monitor.PulseAll(back); } }
    }
    class FakeRadio : IRadio
    {
        static string Mode { get { return Environment.GetEnvironmentVariable("MODE") ?? ""; } }
        public string LocalName { get { return Mode == "none" ? null : "PC"; } }
        public List<Dev> Find(bool q)
        {
            Thread.Sleep(200); var l = new List<Dev> { new Dev { Addr = 2, Name = "거실 TV" } };
            if (Mode != "away") l.Add(new Dev { Addr = 0x112233445566, Name = "ELF_S202_0417", Paired = true }); return l;
        }
        public ILink Connect(Dev d) { if (d.Addr != 0x112233445566) throw new BtException("c", 10060); return new FakeLink(); }
    }
}
