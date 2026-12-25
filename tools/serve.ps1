# Serves the game folder to this computer only, for previewing.
$root = (Resolve-Path "$PSScriptRoot\..").Path.TrimEnd('\') + '\'
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.png' = 'image/png'; '.webmanifest' = 'application/manifest+json' }
$server = New-Object System.Net.HttpListener
$server.Prefixes.Add('http://localhost:8123/')
$server.Start()
Write-Output 'Serving on http://localhost:8123/'
while ($server.IsListening) {
  $c = $server.GetContext()
  try {
    $rel = $c.Request.Url.LocalPath.TrimStart('/')
    if (-not $rel) { $rel = 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root $rel))
    $type = $types[[IO.Path]::GetExtension($file)]
    $c.Response.Headers.Add('Cache-Control', 'no-store')
    if ($type -and $file.StartsWith($root) -and (Test-Path -LiteralPath $file)) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $c.Response.ContentType = $type
      $c.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $c.Response.StatusCode = 404 }
  } catch { Write-Output $_.Exception.Message } finally { try { $c.Response.Close() } catch {} }
}
