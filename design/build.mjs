import fs from 'node:fs'
import {build} from 'esbuild'
const read=name=>fs.readFileSync(name,'utf8')
const save=(name,text)=>fs.writeFileSync(name,text)
const legal=['TOHI# bundles the following open-source assets.\n','Material Color Utilities 0.3.0 and Material Symbols Rounded (Google), Apache 2.0.',
 'The utilities are tree-shaken and minified. The unmodified SVG paths are combined in a symbol sprite.\n',
 read('node_modules/@material/material-color-utilities/LICENSE')]
for(const [font,script,short] of [['google-sans-flex','latin','sans'],['google-sans-code','latin','code'],['readex-pro','arabic','arabic']]){
  const source='node_modules/@fontsource-variable/'+font
  fs.copyFileSync(source+'/files/'+font+'-'+script+'-wght-normal.woff2','fonts/'+short+'.woff2')
  legal.push(font,read(source+'/LICENSE'))
}
const icons=`palette light_mode dark_mode contrast routine close search menu code terminal language
arrow_forward arrow_back arrow_outward play_arrow stop construction download content_copy check check_circle
settings science neurology book_2 book code_blocks architecture devices memory school imagesmode
folder_open add delete edit keyboard_arrow_down fullscreen fullscreen_exit bug_report keyboard
deployed_code open_in_new browse_activity tune refresh save integration_instructions
description more_horiz arrow_downward circle adjust extension hub docs history data_object wand_stars
format_align_left functions graphic_eq menu_book change_history upload_file text_snippet folder_code
edit_note visibility copy_all key keyboard_command_key undo redo settings_ethernet account_tree
layers package_2 stylus tabs image looks_one add_circle stack stacks help
colorize auto_stories rocket_launch check_small table_rows dashboard open_in_full
arrow_right_alt blur_on apps file_open folder_special format_paint view_sidebar library_books
`.trim().split(/\s+/)
const symbols=[]
for(const icon of new Set(icons)){
  const file='node_modules/@material-symbols/svg-400/rounded/'+icon+'.svg'
  if(!fs.existsSync(file)){console.log('Missing',icon);continue}
  const path=read(file).trim().replace(/^<svg.*?>/,'').replace(/<\/svg>$/,'')
  symbols.push('<symbol id="i-'+icon+'" viewBox="0 -960 960 960">'+path+'</symbol>')
}
save('symbols.svg','<svg xmlns="http://www.w3.org/2000/svg" style="display:none">'+symbols.join('')+'</svg>')
save('LICENSES.txt',legal.join('\n\n').replace(/[ \t]+$/gm,''))
await build({entryPoints:['src/material.js'],outfile:'material.js',bundle:true,minify:true,legalComments:'none',
  banner:{js:'/*! TOHI# · includes Google Material Color Utilities, Apache-2.0 · see LICENSES.txt */'},target:'es2020'})
