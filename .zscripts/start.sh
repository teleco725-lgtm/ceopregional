#!/bin/bash
cd /home/z/my-project
export PATH="$PWD/node_modules/.bin:$PATH"
pkill -f "next-server" 2>/dev/null
sleep 2
prisma generate
next build
next start -p 3000
