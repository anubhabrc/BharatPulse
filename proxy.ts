import {NextResponse,type NextRequest} from 'next/server';
// Marks requests for the home route so the root layout embeds the large map/directory dataset only for a full
// page load of "/". Other routes no longer carry ~800 KB of home data in every HTML response.
// Next strips its own RSC request headers before proxy/render, so client navigations are recognised by the
// headers that survive: `next-url` (sent with app-router fetches) or a non-document fetch destination.
export function proxy(request:NextRequest){
  const headers=new Headers(request.headers);
  const navigation=request.headers.has('next-url')||request.headers.get('sec-fetch-dest')==='empty';
  headers.set('x-lb-home',navigation?'rsc':'document');
  headers.set('x-lb-search',request.nextUrl.search);
  return NextResponse.next({request:{headers}});
}
export const config={matcher:['/']};
