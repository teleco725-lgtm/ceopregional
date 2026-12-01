#!/bin/bash
cd /home/z/my-project
pkill -f "next-server" 2>/dev/null
sleep 2
exec bun run start
