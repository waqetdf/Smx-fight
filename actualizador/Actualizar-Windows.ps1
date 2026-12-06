$ErrorActionPreference = 'Stop'

$source = 'https://raw.githubusercontent.com/waqetdf/Smx-fight/main/smx-fight-stars.html'
$game = Join-Path $PSScriptRoot 'smx-fight-stars.html'
$etagFile = Join-Path $PSScriptRoot '.smx-etag'
$lockFile = Join-Path $PSScriptRoot '.smx-windows-lock'
$temp = Join-Path $PSScriptRoot ('.smx-' + [Guid]::NewGuid().ToString('N'))

function Test-GameFile($path) {
    if (-not [IO.File]::Exists($path)) { return $false }
    $stream = [IO.File]::OpenRead($path)
    try {
        $buffer = New-Object byte[] 4096
        $length = $stream.Read($buffer, 0, $buffer.Length)
        $head = [Text.Encoding]::UTF8.GetString($buffer, 0, $length)
        if ($head -notmatch '^\s*<!doctype html>' -or $head -notmatch '<title>SMX Fight Stars') {
            return $false
        }
        $stream.Position = [Math]::Max(0, $stream.Length - $buffer.Length)
        $length = $stream.Read($buffer, 0, $buffer.Length)
        $tail = [Text.Encoding]::UTF8.GetString($buffer, 0, $length)
        return ($tail -match '</script>\s*</html>\s*$')
    } finally {
        $stream.Dispose()
    }
}

try {
    $lock = [IO.File]::Open($lockFile, 'OpenOrCreate', 'ReadWrite', 'None')
    try {
        Add-Type -AssemblyName System.Net.Http
        $client = [Net.Http.HttpClient]::new()
        try {
            $client.Timeout = [TimeSpan]::FromSeconds(60)
            $client.MaxResponseContentBufferSize = 100MB
            if ((Test-GameFile $game) -and [IO.File]::Exists($etagFile)) {
                $tag = $null
                if ([Net.Http.Headers.EntityTagHeaderValue]::TryParse([IO.File]::ReadAllText($etagFile).Trim(), [ref]$tag)) {
                    $client.DefaultRequestHeaders.IfNoneMatch.Add($tag)
                }
            }
            Write-Host 'Buscando actualizaciones en GitHub...'
            $response = $client.GetAsync($source).GetAwaiter().GetResult()
            try {
                switch ([int]$response.StatusCode) {
                    304 { Write-Host 'El juego ya esta actualizado.' }
                    200 {
                        $data = $response.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult()
                        [IO.File]::WriteAllBytes($temp, $data)
                        if (-not (Test-GameFile $temp)) { throw 'GitHub no devolvio un archivo valido del juego.' }

                        # Commit the tag after the game so a failed update is always retried.
                        [IO.File]::Delete($etagFile)
                        if ([IO.File]::Exists($game)) {
                            [IO.File]::Replace($temp, $game, "$temp.anterior")
                        } else {
                            [IO.File]::Move($temp, $game)
                        }
                        if ($response.Headers.ETag) {
                            [IO.File]::WriteAllText($etagFile, $response.Headers.ETag.ToString())
                        }
                        Write-Host 'Actualizacion instalada.'
                    }
                    default { throw "GitHub devolvio HTTP $([int]$response.StatusCode)." }
                }
            } finally {
                $response.Dispose()
            }
        } finally {
            $client.Dispose()
        }
    } finally {
        $lock.Dispose()
        Remove-Item -LiteralPath $temp, "$temp.anterior" -Force -ErrorAction SilentlyContinue
    }
} catch {
    Write-Warning "No se pudo actualizar. $($_.Exception.Message)"
}

try {
    if (-not (Test-GameFile $game)) {
        throw 'Todavia no hay una copia guardada. Conectate a Internet y vuelve a abrir el lanzador.'
    }
    Start-Process -FilePath $game
} catch {
    Write-Host $_.Exception.Message
    exit 1
}
