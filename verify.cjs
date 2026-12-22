'use strict';
for(const file of ['verify-lucky.cjs','verify-order-data.cjs','verify-interactions.cjs','verify-screensaver.cjs','verify-dialogs.cjs']){const result=require('node:child_process').spawnSync(process.execPath,[file],{cwd:__dirname,stdio:'inherit'});if(result.status!==0)process.exit(result.status??1);}
