Write-Host "Building Docker image (Cold start proxy)..."
$buildTime = Measure-Command { docker build -t fluttercraft-runner-spike . }
Write-Host "Build time: $($buildTime.TotalSeconds) seconds"

Write-Host "`nRunning tests (Warm run)..."
$runTime = Measure-Command { docker run --rm fluttercraft-runner-spike }
Write-Host "Run time: $($runTime.TotalSeconds) seconds"
