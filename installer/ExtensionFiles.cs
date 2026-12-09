using System;
using System.IO;
using System.IO.Compression;
using System.Globalization;
using System.Runtime.Serialization.Json;
using System.Xml;

internal static class ExtensionFiles
{
    internal static string Install(string root, ZipArchive package)
    {
        Directory.CreateDirectory(root);
        var destination = Path.Combine(root, "extension");
        var backup = Path.Combine(root, "extension.previous");
        using (File.Open(Path.Combine(root, "setup.lock"), FileMode.OpenOrCreate, FileAccess.Write, FileShare.None))
        {
            if (Directory.Exists(backup))
            {
                if (Directory.Exists(destination)) Directory.Delete(backup, true);
                else Directory.Move(backup, destination);
            }

            var stage = Path.Combine(root, "setup-" + Guid.NewGuid().ToString("N"));
            try
            {
                package.ExtractToDirectory(stage);
                var staged = Path.Combine(stage, "extension");
                foreach (var required in new[] { "manifest.json", "manager.js" })
                    if (!File.Exists(Path.Combine(staged, required)))
                        throw new IOException("安装包缺少 " + required + "。");

                // Under the installation lock, before moving the installed directory.
                var candidate = ReadVersion(staged);
                if (Directory.Exists(destination))
                {
                    var current = ReadVersion(destination);
                    if (candidate.CompareTo(current) < 0)
                        throw new IOException("安装包版本 " + candidate + " 低于已安装的 " + current + "，未覆盖旧目录。");
                }
                Publish(staged, destination, backup);
                return destination;
            }
            finally
            {
                TryRemove(stage);
            }
        }
    }

    private static Version ReadVersion(string folder)
    {
        // The framework JSON reader distinguishes the string "1" from the invalid numeric value 1.
        using (var input = File.OpenRead(Path.Combine(folder, "manifest.json")))
        using (var reader = JsonReaderWriterFactory.CreateJsonReader(input, new XmlDictionaryReaderQuotas()))
        {
            var doc = new XmlDocument { XmlResolver = null };
            doc.Load(reader);
            var root = doc.DocumentElement;
            var versions = root == null ? null : root.SelectNodes("version");
            if (root == null || root.GetAttribute("type") != "object" || versions.Count != 1 ||
                ((XmlElement)versions[0]).GetAttribute("type") != "string")
                throw new InvalidDataException("无法确认扩展 manifest.json 版本，未替换扩展。");

            var pieces = versions[0].InnerText.Split('.');
            var numbers = new int[4];
            if (pieces.Length <= 4)
            {
                for (int i = 0; i < pieces.Length; ++i)
                {
                    ushort n;
                    if (!ushort.TryParse(pieces[i], NumberStyles.None, CultureInfo.InvariantCulture, out n)
                        || pieces[i] != n.ToString(CultureInfo.InvariantCulture))
                        throw new InvalidDataException("扩展版本格式无效，未替换扩展。");
                    numbers[i] = n;
                }
                if (numbers[0] + numbers[1] + numbers[2] + numbers[3] > 0)
                    return new Version(numbers[0], numbers[1], numbers[2], numbers[3]);
            }
            throw new InvalidDataException("扩展版本格式无效，未替换扩展。");
        }
    }

    internal static void Publish(string staged, string destination, string backup)
    {
        // Keep the original path and replace the entire folder after extraction succeeds.
        var hadPrevious = Directory.Exists(destination);
        if (hadPrevious) Directory.Move(destination, backup);
        try
        {
            Directory.Move(staged, destination);
        }
        catch
        {
            if (hadPrevious)
            {
                try { Directory.Move(backup, destination); }
                catch (Exception recovery)
                {
                    throw new IOException("未能恢复原扩展目录。旧版已保留在 " + backup + "，可重新运行安装器恢复。", recovery);
                }
            }
            throw;
        }
        TryRemove(backup);
    }

    private static void TryRemove(string folder)
    {
        try { if (Directory.Exists(folder)) Directory.Delete(folder, true); }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }
}
