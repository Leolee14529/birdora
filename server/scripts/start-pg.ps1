# 启动便携版 PostgreSQL（端口 5433，避开系统已占用的 5432）
& "F:\Desktop\pg17\pgsql\bin\pg_ctl.exe" -D F:\Desktop\pg17\data -l F:\Desktop\pg17\pg.log -o "-p 5433" start
Write-Host "PostgreSQL 已在 localhost:5433 启动（库: birdora, 用户: postgres/postgres）"
