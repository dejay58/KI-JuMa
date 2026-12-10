// Stateful SSE decoder: supports split frames, CRLF and multiline data.
function createSSE(onData) {
  let pending='';
  return {
    push(chunk) {
      pending+=chunk;
      let match;
      while((match=/\r?\n\r?\n/.exec(pending))){
        const block=pending.slice(0,match.index);
        pending=pending.slice(match.index+match[0].length);
        const data=block.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).replace(/^ /,'')).join('\n');
        if(data)onData(data);
      }
    },
    finish(){if(pending.trim())this.push('\n\n')},
  };
}
module.exports={createSSE};
