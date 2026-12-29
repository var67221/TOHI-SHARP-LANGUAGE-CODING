const path = require('node:path')
const {runTests} = require('@vscode/test-electron')
runTests({
  version:'1.100.3',
  extensionDevelopmentPath:path.resolve(__dirname,'..'),
  extensionTestsPath:path.join(__dirname,'index.cjs'),
  launchArgs:['--disable-gpu','--disable-workspace-trust','--disable-extensions']
}).catch(error=>{console.error(error);process.exitCode=1})
