import http from 'http';
http.createServer((q,r)=>{let b='';q.on('data',d=>b+=d);q.on('end',()=>{
if(q.url.endsWith('/models')){r.setHeader('content-type','application/json');return r.end('{"data":[{"id":"mock-1"}]}')}
const j=JSON.parse(b||'{}');
if(j.stream){r.setHeader('content-type','text/event-stream');return r.end('data: {"id":"x","object":"chat.completion.chunk","choices":[{"index":0,"delta":{"content":"streamed-ok"},"finish_reason":null}]}\n\ndata: [DONE]\n\n')}
r.setHeader('content-type','application/json');r.end(JSON.stringify({id:'x',object:'chat.completion',model:'mock-1',choices:[{index:0,message:{role:'assistant',content:'reply-ok'},finish_reason:'stop'}],usage:{prompt_tokens:7,completion_tokens:5,total_tokens:12}}))})}).listen(4556,'127.0.0.1');
