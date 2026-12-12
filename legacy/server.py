import json,socket,datetime,concurrent.futures
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.request import Request,urlopen
from pathlib import Path
CITY,LAT,LON='서울',37.5665,126.978
def get(url):
 with urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0 CartaDesk'}),timeout=7) as r:return json.load(r)
def quote(pair):
 name,s=pair
 try:
  m=get('https://query1.finance.yahoo.com/v8/finance/chart/'+s+'?interval=1d&range=5d')['chart']['result'][0]['meta']
  return name+'   '+format(m['regularMarketPrice'],',.2f')+'  '+datetime.datetime.fromtimestamp(m['regularMarketTime']).strftime('%m/%d')
 except Exception:return name+'   —'
def weather():
 try:
  a=get(f'https://api.open-meteo.com/v1/forecast?latitude={LAT}&longitude={LON}&timezone=Asia%2FSeoul&current=temperature_2m,relative_humidity_2m&daily=weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max')
  d=a['daily'];c=a['current']
  out=[CITY+'   '+str(c['temperature_2m'])+'°','습도 '+str(c['relative_humidity_2m'])+'%    '+c['time'][-5:]+' 기준']
  for i in range(7):
   w=d['weather_code'][i];desc='맑음' if w<2 else '흐림' if w<4 else '안개' if w<50 else '눈' if 71<=w<=77 or w in (85,86) else '뇌우' if w>=95 else '비'
   out.append("%s    %s     %d° / %d°     %s%%"%(d['time'][i][5:],desc,round(d['temperature_2m_min'][i]),round(d['temperature_2m_max'][i]),d['precipitation_probability_max'][i]))
  return out
 except Exception:return ['날씨 수신 실패']+['—']*8
def data():
 with concurrent.futures.ThreadPoolExecutor(7) as pool:
  w=pool.submit(weather)
  q=pool.map(quote,zip(['코스피','코스닥','나스닥','S&P 500','원/달러','BTC/USD'],['%5EKS11','%5EKQ11','%5EIXIC','%5EGSPC','KRW=X','BTC-USD']))
  return '|'.join(w.result()+list(q)+['Open-Meteo · Yahoo Finance   /   30분 간격']).encode()
class Server(BaseHTTPRequestHandler):
 def do_GET(self):
  if self.path=='/':b=b'<meta charset=utf-8><h1>Carta Desk</h1><a href="/Carta.apk" style="font-size:36px">Download APK</a>';mime='text/html'
  elif self.path=='/Carta.apk':b=Path(__file__).with_name('Carta.apk').read_bytes();mime='application/vnd.android.package-archive'
  elif self.path=='/data':b=data();mime='text/plain; charset=utf-8'
  else:return self.send_error(404)
  self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(b)))
  if self.path.endswith('.apk'):self.send_header('Content-Disposition','attachment; filename="Carta.apk"')
  self.end_headers();self.wfile.write(b)
if __name__=='__main__':
 import sys
 with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as s:
  if len(sys.argv)==1:s.connect(('1.1.1.1',53))
  ip=sys.argv[1] if len(sys.argv)>1 else s.getsockname()[0]
 print('크레마 브라우저에서 열기  http://'+ip+':8787/',flush=True)
 ThreadingHTTPServer((ip,8787),Server).serve_forever()
