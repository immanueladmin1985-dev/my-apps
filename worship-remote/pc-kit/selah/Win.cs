using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace SelahRemote
{
    // 윈도우에 들어 있는 블루투스 기능만 쓴다
    public static class Native
    {
        [StructLayout(LayoutKind.Sequential)]
        public struct QuerySet
        {
            public int dwSize; public IntPtr name, classId, version, comment; public int ns; public IntPtr provider, context;
            public int nProt; public IntPtr prot, query; public int nAddr; public IntPtr addr; public int outFlags; public IntPtr blob;
        }
        [StructLayout(LayoutKind.Sequential)] public struct SockAddress { public IntPtr p; public int len; }
        [StructLayout(LayoutKind.Sequential)] public struct CsAddr { public SockAddress local, remote; public int type, proto; }
        [StructLayout(LayoutKind.Sequential)]
        public struct Search { public int dwSize; public int authenticated, remembered, unknown, connected, inquiry; public byte timeout; public IntPtr radio; }

        [DllImport("ws2_32.dll")] public static extern int WSAStartup(ushort v, byte[] data);
        [DllImport("ws2_32.dll", SetLastError = true)] public static extern IntPtr socket(int af, int type, int proto);
        [DllImport("ws2_32.dll", SetLastError = true)] public static extern int connect(IntPtr s, byte[] a, int n);
        [DllImport("ws2_32.dll", SetLastError = true)] public static extern int recv(IntPtr s, [In, Out] byte[] b, int n, int f);
        [DllImport("ws2_32.dll", SetLastError = true)] public static extern int send(IntPtr s, IntPtr b, int n, int f);
        [DllImport("ws2_32.dll")] public static extern int shutdown(IntPtr s, int how);
        [DllImport("ws2_32.dll")] public static extern int closesocket(IntPtr s);

        [DllImport("bthprops.cpl", SetLastError = true)] public static extern IntPtr BluetoothFindFirstRadio(ref int size, out IntPtr radio);
        [DllImport("bthprops.cpl")] public static extern int BluetoothFindRadioClose(IntPtr h);
        [DllImport("bthprops.cpl")] public static extern int BluetoothGetRadioInfo(IntPtr radio, IntPtr info);
        [DllImport("bthprops.cpl", SetLastError = true)] public static extern IntPtr BluetoothFindFirstDevice(ref Search s, IntPtr info);
        [DllImport("bthprops.cpl", SetLastError = true)] public static extern int BluetoothFindNextDevice(IntPtr h, IntPtr info);
        [DllImport("bthprops.cpl")] public static extern int BluetoothFindDeviceClose(IntPtr h);
        [DllImport("kernel32.dll")] public static extern int CloseHandle(IntPtr h);

        public const int RadioInfo = 520, RadioName = 16, DeviceInfo = 560, DevAddr = 8, DevConnected = 20, DevRemembered = 24, DevName = 64;

        // 시작할 때 구조체 크기가 윈도우와 맞는지 본다
        public static bool LayoutOk()
        {
            bool x = IntPtr.Size == 8;
            return Marshal.SizeOf(typeof(QuerySet)) == (x ? 120 : 60) && Marshal.SizeOf(typeof(CsAddr)) == (x ? 40 : 24) && Marshal.SizeOf(typeof(Search)) == (x ? 40 : 32)
                && (int)Marshal.OffsetOf(typeof(Search), "radio") == (x ? 32 : 28) && (int)Marshal.OffsetOf(typeof(QuerySet), "context") == (x ? 56 : 28)
                && (int)Marshal.OffsetOf(typeof(QuerySet), "addr") == (x ? 96 : 48) && (int)Marshal.OffsetOf(typeof(QuerySet), "blob") == (x ? 112 : 56);
        }

        public static byte[] Sock(ulong addr, Guid id, uint port)
        {
            var b = new byte[30]; b[0] = 32;
            Array.Copy(BitConverter.GetBytes(addr), 0, b, 2, 8); Array.Copy(id.ToByteArray(), 0, b, 10, 16); Array.Copy(BitConverter.GetBytes(port), 0, b, 26, 4);
            return b;
        }
        public static readonly IntPtr Bad = new IntPtr(-1);
        public static BtException Fail(string what) { return new BtException(what, Marshal.GetLastWin32Error()); }
    }

    public class WinLink : ILink
    {
        IntPtr s; int closed;
        public ulong Remote { get; private set; }
        public WinLink(IntPtr h, ulong remote) { s = h; Remote = remote; }
        public int Recv(byte[] buf) { int n = Native.recv(s, buf, buf.Length, 0); if (n < 0) throw Native.Fail("recv"); return n; }
        public void Send(byte[] buf, int n)
        {
            var g = GCHandle.Alloc(buf, GCHandleType.Pinned);
            try
            {
                int at = 0;
                while (at < n) { int k = Native.send(s, new IntPtr(g.AddrOfPinnedObject().ToInt64() + at), n - at, 0); if (k <= 0) throw Native.Fail("send"); at += k; }
            }
            finally { g.Free(); }
        }
        public void Close() { if (Interlocked.Exchange(ref closed, 1) == 0) { Native.shutdown(s, 2); Native.closesocket(s); } }
    }

    public class WinRadio : IRadio
    {
        public WinRadio() { Native.WSAStartup(0x0202, new byte[1024]); }

        public string LocalName
        {
            get
            {
                IntPtr r; int size = 4; var f = Native.BluetoothFindFirstRadio(ref size, out r);
                if (f == IntPtr.Zero) return null;
                Native.BluetoothFindRadioClose(f);
                var p = Marshal.AllocHGlobal(Native.RadioInfo);
                try
                {
                    for (int i = 0; i < Native.RadioInfo; i++) Marshal.WriteByte(p, i, 0);
                    Marshal.WriteInt32(p, Native.RadioInfo);
                    string n = Native.BluetoothGetRadioInfo(r, p) == 0 ? Marshal.PtrToStringUni(new IntPtr(p.ToInt64() + Native.RadioName)) : "";
                    return string.IsNullOrEmpty(n) ? Environment.MachineName : n;
                }
                finally { Marshal.FreeHGlobal(p); Native.CloseHandle(r); }
            }
        }

        public List<Dev> Find(bool inquiry)
        {
            var l = new List<Dev>();
            var q = new Native.Search { authenticated = 1, remembered = 1, unknown = 1, connected = 1, inquiry = inquiry ? 1 : 0, timeout = 8 };
            q.dwSize = Marshal.SizeOf(typeof(Native.Search));
            var p = Marshal.AllocHGlobal(Native.DeviceInfo);
            try
            {
                Clear(p); var h = Native.BluetoothFindFirstDevice(ref q, p);
                if (h == IntPtr.Zero)
                {
                    int e = Marshal.GetLastWin32Error(); if (e == 259) return l;
                    throw new BtException("찾기", e);
                }
                do
                {
                    string name = Marshal.PtrToStringUni(new IntPtr(p.ToInt64() + Native.DevName));
                    if (!string.IsNullOrEmpty(name))
                        l.Add(new Dev { Addr = (ulong)Marshal.ReadInt64(p, Native.DevAddr), Name = name, Connected = Marshal.ReadInt32(p, Native.DevConnected) != 0, Paired = Marshal.ReadInt32(p, Native.DevRemembered) != 0 });
                    Clear(p);
                } while (Native.BluetoothFindNextDevice(h, p) != 0);
                Native.BluetoothFindDeviceClose(h);
            }
            finally { Marshal.FreeHGlobal(p); }
            return l;
        }
        static void Clear(IntPtr p) { for (int i = 0; i < Native.DeviceInfo; i++) Marshal.WriteByte(p, i, 0); Marshal.WriteInt32(p, Native.DeviceInfo); }

        public static string AddrText(ulong a) { var s = a.ToString("X12"); return "(" + s.Substring(0, 2) + ":" + s.Substring(2, 2) + ":" + s.Substring(4, 2) + ":" + s.Substring(6, 2) + ":" + s.Substring(8, 2) + ":" + s.Substring(10, 2) + ")"; }

        // 통로 번호는 윈도우가 시리얼(SPP) 이름으로 찾는다
        public ILink Connect(Dev d)
        {
            var s = Native.socket(32, 1, 3); if (s == Native.Bad) throw Native.Fail("소켓");
            if (Native.connect(s, Native.Sock(d.Addr, Proto.Spp, 0), 30) != 0) { var e = Native.Fail("연결"); Native.closesocket(s); throw e; }
            return new WinLink(s, d.Addr);
        }
    }
}
