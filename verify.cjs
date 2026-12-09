'use strict';
const result=require('node:child_process').spawnSync(process.execPath,['verify-order-data.cjs'],{cwd:__dirname,stdio:'inherit'});process.exit(result.status??1);
