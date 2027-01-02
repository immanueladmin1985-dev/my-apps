using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Net;
using System.Text;

namespace SelahRemote
{
    // SQLite 파일에서 표 하나를 처음부터 끝까지 읽기만 한다
    public class SqliteFile
    {
        readonly byte[] f; readonly int page, usable; readonly Encoding enc;
        public readonly Dictionary<string, KeyValuePair<int, string>> Tables = new Dictionary<string, KeyValuePair<int, string>>(StringComparer.OrdinalIgnoreCase);

        public SqliteFile(byte[] data)
        {
            f = data;
            if (f.Length < 512 || Encoding.ASCII.GetString(f, 0, 15) != "SQLite format 3") throw new FormatException("곡 목록 파일이 아님");
            page = (f[16] << 8) | f[17]; if (page == 1) page = 65536;
            if (page < 512 || (page & (page - 1)) != 0) throw new FormatException("쪽 크기가 이상함");
            usable = page - f[20]; int e = (int)U32(56); enc = e == 2 ? Encoding.Unicode : e == 3 ? Encoding.BigEndianUnicode : Encoding.UTF8;
            foreach (var r in Rows(1)) if (r.Value.Length >= 5 && (r.Value[0] as string) == "table" && r.Value[1] is string && r.Value[3] is long && r.Value[4] is string)
                    Tables[(string)r.Value[1]] = new KeyValuePair<int, string>((int)(long)r.Value[3], (string)r.Value[4]);
        }
        uint U32(int p) { return ((uint)f[p] << 24) | ((uint)f[p + 1] << 16) | ((uint)f[p + 2] << 8) | f[p + 3]; }
        long Var(ref int p) { long v = 0; for (int i = 0; i < 8; i++) { byte b = f[p++]; v = (v << 7) | (uint)(b & 127); if (b < 128) return v; } return (v << 8) | f[p++]; }

        IEnumerable<KeyValuePair<long, object[]>> Rows(int root)
        {
            var todo = new Stack<int>(); var seen = new HashSet<int>(); todo.Push(root);
            while (todo.Count > 0)
            {
                int n = todo.Pop(); if (n < 1 || (long)n * page > f.Length || !seen.Add(n)) throw new FormatException("쪽 번호가 이상함");
                int at = (n - 1) * page, h = at + (n == 1 ? 100 : 0), type = f[h], cells = (f[h + 3] << 8) | f[h + 4];
                if (type == 5)
                {
                    todo.Push((int)U32(h + 8));
                    for (int i = cells - 1; i >= 0; i--) { int c = at + ((f[h + 12 + i * 2] << 8) | f[h + 13 + i * 2]); todo.Push((int)U32(c)); }
                }
                else if (type == 13) for (int i = 0; i < cells; i++) yield return Cell(at + ((f[h + 8 + i * 2] << 8) | f[h + 9 + i * 2]));
                else throw new FormatException("표가 아님");
            }
        }

        KeyValuePair<long, object[]> Cell(int p)
        {
            long size = Var(ref p), id = Var(ref p); if (size < 0 || size > f.Length) throw new FormatException("줄 크기가 이상함");
            var d = new byte[size]; int max = usable - 35, local = (int)size;
            if (size > max) { int min = (usable - 12) * 32 / 255 - 23, k = min + (int)((size - min) % (usable - 4)); local = k <= max ? k : min; }
            Array.Copy(f, p, d, 0, local); int got = local; uint next = local < size ? U32(p + local) : 0;
            while (got < size)
            {
                if (next < 1 || (long)next * page > f.Length) throw new FormatException("이어진 쪽이 이상함");
                int a = (int)(next - 1) * page, m = (int)Math.Min(usable - 4, size - got); next = U32(a); Array.Copy(f, a + 4, d, got, m); got += m;
            }
            int q = 0; long head = V(d, ref q), body = head; var l = new List<object>();
            while (q < head)
            {
                long t = V(d, ref q); int b = (int)body;
                if (t == 0) l.Add(null);
                else if (t <= 6) { int w = t == 5 ? 6 : t == 6 ? 8 : (int)t; long v = (sbyte)d[b]; for (int i = 1; i < w; i++) v = (v << 8) | d[b + i]; l.Add(v); body += w; }
                else if (t == 7) { var x = new byte[8]; for (int i = 0; i < 8; i++) x[i] = d[b + 7 - i]; l.Add(BitConverter.ToDouble(x, 0)); body += 8; }
                else if (t <= 9) l.Add(t - 8);
                else { int w = (int)((t - 12) / 2); if ((t & 1) == 1) l.Add(enc.GetString(d, b, w)); else { var x = new byte[w]; Array.Copy(d, b, x, 0, w); l.Add(x); } body += w; }
            }
            return new KeyValuePair<long, object[]>(id, l.ToArray());
        }
        static long V(byte[] d, ref int p) { long v = 0; for (int i = 0; i < 8; i++) { byte b = d[p++]; v = (v << 7) | (uint)(b & 127); if (b < 128) return v; } return (v << 8) | d[p++]; }

        // 만들 때 적은 글에서 칸 이름을 순서대로
        public static List<string> Columns(string sql)
        {
            var l = new List<string>(); int p = sql.IndexOf('('), depth = 0, from = p + 1; var parts = new List<string>();
            for (int i = p; i < sql.Length && p >= 0; i++)
            {
                char c = sql[i];
                if (c == '\'' || c == '"' || c == '`' || c == '[') { char e = c == '[' ? ']' : c; int j = sql.IndexOf(e, i + 1); if (j < 0) break; i = j; continue; }
                if (c == '(') depth++;
                else if (c == ')') { if (--depth == 0) { parts.Add(sql.Substring(from, i - from)); break; } }
                else if (c == ',' && depth == 1) { parts.Add(sql.Substring(from, i - from)); from = i + 1; }
            }
            foreach (var part in parts)
            {
                var s = part.Trim(); if (s == "") continue; string n; char q = s[0];
                if (q == '[' || q == '"' || q == '`' || q == '\'') { int e = s.IndexOf(q == '[' ? ']' : q, 1); n = e > 0 ? s.Substring(1, e - 1) : s; }
                else { int e = 0; while (e < s.Length && !char.IsWhiteSpace(s[e]) && s[e] != '(') e++; n = s.Substring(0, e); var u = n.ToUpperInvariant(); if (u == "PRIMARY" || u == "UNIQUE" || u == "CHECK" || u == "FOREIGN" || u == "CONSTRAINT") continue; }
                l.Add(n);
            }
            return l;
        }

        public IEnumerable<Func<string, object>> Read(string table)
        {
            KeyValuePair<int, string> t; if (!Tables.TryGetValue(table, out t)) yield break;
            var at = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase); var names = Columns(t.Value); for (int i = 0; i < names.Count; i++) at[names[i]] = i;
            foreach (var r in Rows(t.Key)) { var v = r.Value; yield return k => { int i; return at.TryGetValue(k, out i) && i < v.Length ? v[i] : null; }; }
        }
    }

    public class Song { public int Wire, Number; public Book Book; public string Title = "", Sub = "", Line = "", Key = "", Keys = ""; public string Name { get { return Numbers.Name(Book, Number); } } }

    public class SongBook
    {
        public readonly List<Song> All = new List<Song>(); readonly Dictionary<int, Song> by = new Dictionary<int, Song>();
        public Song Get(int wire) { Song s; return by.TryGetValue(wire, out s) ? s : null; }

        static string Str(object o) { return o == null ? "" : (o as string ?? Convert.ToString(o, CultureInfo.InvariantCulture)).Replace("\0", "").Trim(); }
        static int Int(object o) { if (o is long) { long v = (long)o; return v > 0 && v < int.MaxValue ? (int)v : 0; } int n; return int.TryParse(Str(o), NumberStyles.Integer, CultureInfo.InvariantCulture, out n) ? n : 0; }

        public static SongBook Load(byte[] data)
        {
            var b = new SongBook(); var db = new SqliteFile(data);
            foreach (var r in db.Read("TB_Song"))
            {
                int w = Int(r("Number")), n; Book k; if (!Numbers.Read(w, out k, out n)) continue;
                string t = Str(r("KorTitle")); if (t == "") t = Str(r("Title")); Song s;
                if (!b.by.TryGetValue(w, out s)) { s = new Song { Wire = w, Number = n, Book = k, Title = t, Sub = Str(r("SubTitle")), Line = Str(r("Main")) }; b.by[w] = s; b.All.Add(s); }
                s.Key += " " + Str(r("Title")) + " " + t + " " + Str(r("SubTitle")) + " " + Str(r("Main"));
            }
            foreach (var r in db.Read("TB_FmList"))
            {
                Song s; if (!b.by.TryGetValue(Int(r("Number")), out s)) continue;
                var t = Str(r("Title")); if (t != "" && Plain(t) != Plain(s.Title) && s.Key.IndexOf(t, StringComparison.Ordinal) < 0) { if (s.Line == "") s.Line = t; s.Key += " " + t; }
            }
            if (b.All.Count == 0) throw new FormatException("찬송가를 찾지 못함");
            foreach (var s in b.All) { s.Key = Plain(s.Key); s.Keys = First(s.Key); s.Title = s.Title == "" ? s.Line : s.Title; }
            b.All.Sort((x, y) => x.Book != y.Book ? x.Book - y.Book : x.Number - y.Number);
            return b;
        }

        // 띄어쓰기와 기호를 빼고 견준다
        public static string Plain(string s) { var b = new StringBuilder(); foreach (char c in s.Normalize(NormalizationForm.FormC).ToLowerInvariant()) if (char.IsLetterOrDigit(c)) b.Append(c); return b.ToString(); }
        const string Cho = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
        public static string First(string s) { var b = new StringBuilder(); foreach (char c in s) b.Append(c >= 0xAC00 && c <= 0xD7A3 ? Cho[(c - 0xAC00) / 588] : c); return b.ToString(); }
        static bool OnlyCho(string s) { foreach (char c in s) if (Cho.IndexOf(c) < 0) return false; return s != ""; }

        public static List<Song> Find(SongBook book, string text, Book? only, int max)
        {
            var l = new List<Song>(); text = text.Trim(); var digits = text.Replace("장", "").Replace("번", "").Trim(); int n;
            if (digits.Length <= 5 && int.TryParse(digits, NumberStyles.None, CultureInfo.InvariantCulture, out n))
            {
                foreach (Book b in new[] { Book.New, Book.Old, Book.Gospel })
                {
                    if (only.HasValue && only.Value != b) continue; int w = Numbers.Wire(b, n); if (w == 0) continue;
                    var s = book == null ? null : book.Get(w);
                    l.Add(s ?? new Song { Wire = w, Number = n, Book = b });
                }
                return l;
            }
            if (book == null) return l;
            var key = Plain(text); if (key == "") { if (text == "") foreach (var s in book.All) if (!only.HasValue || s.Book == only.Value) { l.Add(s); if (l.Count >= max) break; } return l; }
            bool cho = OnlyCho(key); var rest = new List<Song>();
            foreach (var s in book.All)
            {
                if (only.HasValue && s.Book != only.Value) continue;
                int at = (cho ? s.Keys : s.Key).IndexOf(key, StringComparison.Ordinal); if (at < 0) continue;
                if (Plain(s.Title).StartsWith(key, StringComparison.Ordinal) || cho && First(Plain(s.Title)).StartsWith(key, StringComparison.Ordinal)) l.Add(s); else rest.Add(s);
            }
            l.AddRange(rest); if (l.Count > max) l.RemoveRange(max, l.Count - max); return l;
        }
    }

    public static class SongStore
    {
        public static string Address = "https://www.elf.co.kr/pds/choice/new_sellasqldb.db";
        public static string Dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SelahRemote");
        static string FilePath { get { return Path.Combine(Dir, "songs.db"); } }
        public static SongBook Saved() { try { return File.Exists(FilePath) ? SongBook.Load(File.ReadAllBytes(FilePath)) : null; } catch (Exception) { return null; } }

        // 셀라 회사 홈페이지에서 곡 목록을 한 번 받아 이 컴퓨터에만 둔다
        public static SongBook Download(Action<int> got)
        {
            ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072;
            var q = (HttpWebRequest)WebRequest.Create(Address); q.Timeout = 20000; q.ReadWriteTimeout = 30000; q.UserAgent = "SelahRemote";
            using (var a = (HttpWebResponse)q.GetResponse()) using (var s = a.GetResponseStream()) using (var m = new MemoryStream())
            {
                var b = new byte[65536]; int n; while ((n = s.Read(b, 0, b.Length)) > 0) { m.Write(b, 0, n); if (m.Length > 300L << 20) throw new FormatException("파일이 너무 큼"); got((int)(m.Length >> 10)); }
                if (a.ContentLength > 0 && m.Length != a.ContentLength) throw new IOException("받다가 끊김");
                var data = m.ToArray(); var book = SongBook.Load(data);
                try { Directory.CreateDirectory(Dir); File.WriteAllBytes(FilePath + ".new", data); if (File.Exists(FilePath)) File.Delete(FilePath); File.Move(FilePath + ".new", FilePath); } catch (Exception) { }
                return book;
            }
        }
    }
}
