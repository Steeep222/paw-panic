import fs from 'node:fs'
const read=file=>fs.readFileSync(new URL(file,import.meta.url),'utf8')
const font=fs.readFileSync(new URL('jua.woff2',import.meta.url)).toString('base64')
const scripts=['tracks.js','physics.js','art.js','words.js','menus.js','race.js','network.js'].map(read).join('\n')
const page=read('template.html').replace('TYPEFACE',font).replace('GAME_SCRIPTS',()=>scripts)
 .replace('</head>',()=>'<!--\n'+read('font-license.txt').replaceAll('--','- -')+'\n--></head>')
export const output='const page='+JSON.stringify(page)+';\n'+read('tracks.js')+'\n'+read('engine.js')+'\nexport default {fetch(request,env){return serve(request,env.DB)}}\n'
if(process.argv.includes('--build')){
 fs.mkdirSync('dist/server',{recursive:true})
 fs.writeFileSync('dist/server/index.js',output)
}
