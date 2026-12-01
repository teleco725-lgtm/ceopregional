#!/bin/bash
cd /home/z/my-project
pkill -f "next-server" 2>/dev/null
sleep 2
exec npx next dev -p 3000
