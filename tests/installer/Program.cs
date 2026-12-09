// Uses real ZIP files and the production installer method, but only disposable directories.
using System;
using System.IO;
using System.IO.Compression;

internal static class GuardTests
{
    private static int passed;
    private static string Manifest(string version)
    {
        return "{\"manifest_version\":3,\"name\":\"fixture\",\"version\":\"" + version + "\"}";
    }

    private static void Put(ZipArchive zip, string path, string value)
    {
        using (var w = new StreamWriter(zip.CreateEntry(path).Open())) w.Write(value);
    }

    private static void Case(string name, string oldJson, string newJson, bool allow)
    {
        var root = Path.Combine(Path.GetTempPath(), "courseware-guard-test-" + Guid.NewGuid().ToString("N"));
        var dst = Path.Combine(root, "extension");
        Directory.CreateDirectory(root);
        try
        {
            if (oldJson != null)
            {
                Directory.CreateDirectory(dst);
                File.WriteAllText(Path.Combine(dst, "manager.js"), "original");
                File.WriteAllText(Path.Combine(dst, "manifest.json"), oldJson);
            }
            bool success = false;
            Exception failure = null;
            using (var bytes = new MemoryStream())
            {
                using (var zip = new ZipArchive(bytes, ZipArchiveMode.Create, true))
                {
                    if (newJson != null) Put(zip, "extension/manifest.json", newJson);
                    Put(zip, "extension/manager.js", "replacement");
                }
                bytes.Position = 0;
                using (var zip = new ZipArchive(bytes, ZipArchiveMode.Read))
                {
                    try { ExtensionFiles.Install(root, zip); success = true; }
                    catch (Exception e) { failure = e; }
                }
            }
            if (success != allow) throw new Exception(name + " returned unexpected result", failure);
            if ((oldJson != null || allow) &&
                File.ReadAllText(Path.Combine(dst, "manager.js")) != (allow ? "replacement" : "original"))
                throw new Exception(name + " changed the wrong files");
            if (!allow && oldJson != null && File.ReadAllText(Path.Combine(dst, "manifest.json")) != oldJson)
                throw new Exception(name + " altered the existing manifest");
            if (!allow && oldJson == null && Directory.Exists(dst)) throw new Exception(name + " installed unexpectedly");
            if (Directory.GetDirectories(root, "setup-*").Length != 0) throw new Exception(name + " leaked a stage directory");
            ++passed; Console.WriteLine("PASS " + name);
        }
        finally { Directory.Delete(root, true); }
    }

    public static int Main()
    {
        Case("first install", null, Manifest("1.0.10"), true);
        Case("numeric upgrade", Manifest("1.0.9"), Manifest("1.0.10"), true);
        Case("equal", Manifest("1.2.3"), Manifest("1.2.3"), true);
        Case("equal padded", Manifest("1.0.10.0"), Manifest("1.0.10"), true);
        Case("downgrade", Manifest("1.0.10"), Manifest("1.0.9"), false);
        Case("max component", Manifest("1"), Manifest("65535.0.0.65535"), true);
        Case("invalid existing", "{", Manifest("2.0"), false);
        Case("missing candidate manifest", Manifest("1.2"), null, false);
        Case("malformed candidate", Manifest("1.2"), "{", false);
        Case("numeric JSON value", null, "{\"version\":2}", false);
        Case("duplicate field", null, "{\"version\":\"2\",\"version\":\"1\"}", false);
        Case("nested field", null, "{\"child\":{\"version\":\"2\"}}", false);
        foreach (var bad in new[]{"0.0.0","01","1.65536","1.2.3.4.5","2.0-beta","2 ","1.-1","1..2"})
            Case("invalid " + bad, Manifest("1"), Manifest(bad), false);
        Console.WriteLine(passed + " passed"); return 0;
    }
}
