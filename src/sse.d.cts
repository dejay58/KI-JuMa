export function createSSE(onData:(data:string)=>void):{push(chunk:string):void;finish():void};
