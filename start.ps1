Write-Host "Starting Food Bachao (Team TORRENT - SciX India Hackathon)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd D:\scix-food-waste-ecosystem\backend; D:\scix-food-waste-ecosystem\venv\Scripts\uvicorn.exe app:app --host 127.0.0.1 --port 8000 --reload"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd D:\scix-food-waste-ecosystem\frontend; npm.cmd run dev"
Write-Host "Backend: http://127.0.0.1:8000 | Frontend: http://localhost:5173" -ForegroundColor Cyan
