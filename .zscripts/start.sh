#!/bin/bash
cd /home/z/my-project
pkill -f "next-server" 2>/dev/null
sleep 2
bunx prisma generate
bun run build
exec next start -p 3000
