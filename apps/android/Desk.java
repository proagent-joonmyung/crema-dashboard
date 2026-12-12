package kr.proagent.cartadesk;
import android.app.*;
import android.content.*;
import android.os.*;
import android.widget.*;
import android.view.*;
import android.graphics.*;
import java.io.*;
import java.net.*;
import java.util.*;
import java.text.SimpleDateFormat;
public class Desk extends Activity {
 Handler h=new Handler();
 String ip="",data="",status="화면을 눌러 맥 IP 설정";
 View screen;
 int generation;
 String clock(String f){return new SimpleDateFormat(f,Locale.KOREAN).format(new Date());}
 Runnable tick=new Runnable(){public void run(){screen.invalidate();h.postDelayed(this,60000-System.currentTimeMillis()%60000);}};
 Runnable fetch=new Runnable(){public void run(){
 if(ip.length()==0)return;
 final int g=++generation;
 final String address=ip;
 status="갱신 중";screen.invalidate();
 new Thread(new Runnable(){public void run(){
 try{
 URLConnection c=new URL("http://"+address+":8787/data").openConnection();
 c.setConnectTimeout(6000);c.setReadTimeout(25000);
 BufferedReader r=new BufferedReader(new InputStreamReader(c.getInputStream(),"UTF-8"));
 final String line=r.readLine();r.close();
 if(line==null||line.length()>1600||line.split("[|]").length!=16)throw new IOException();
 h.post(new Runnable(){public void run(){if(g==generation){data=line;status=clock("HH:mm")+" 수신";screen.invalidate();}}});
 }catch(Exception e){h.post(new Runnable(){public void run(){if(g==generation){status="연결 실패 · IP 확인";screen.invalidate();}}});}
 }}).start();h.postDelayed(this,1800000);
 }};
 protected void onResume(){super.onResume();tick.run();fetch.run();}
 protected void onPause(){super.onPause();h.removeCallbacks(tick);h.removeCallbacks(fetch);generation++;}
 public void onCreate(Bundle b){super.onCreate(b);getWindow().addFlags(128);
 ip=getPreferences(0).getString("ip","");
 screen=new View(this){
 Paint p=new Paint(1);
 void label(Canvas c,String s,int x,int y,int size){p.setTextSize(size);c.drawText(s,x,y,p);}
 protected void onDraw(Canvas c){
 c.drawColor(Color.WHITE);c.scale(getWidth()/1448f,getHeight()/1072f);
 p.setStrokeWidth(3);label(c,clock("yyyy년 M월 d일 EEEE"),45,83,41);
 label(c,status,765,83,32);label(c,"설정 / 갱신",1210,83,32);
 c.drawLine(45,118,1400,118,p);
 label(c,clock("HH:mm"),35,355,196);
 label(c,"7일 예보     최저 / 최고 · 강수",720,212,41);
 label(c,"주요 지표",45,670,37);c.drawLine(45,693,635,693,p);
 if(data.length()>0){String[] a=data.split("[|]");
 label(c,a[0],45,482,58);label(c,a[1],45,558,34);
 for(int i=0;i<7;i++){label(c,a[2+i],720,305+i*103,33);c.drawLine(720,333+i*103,1400,333+i*103,p);}
 for(int i=0;i<6;i++)label(c,a[9+i],45,744+i*49,31);
 label(c,a[15],720,1030,23);
 }else{label(c,"화면을 눌러 맥 IP 입력",45,490,38);label(c,"날씨와 시세 연결 대기",720,340,36);}
 }};
 setContentView(screen);
 screen.setOnClickListener(new View.OnClickListener(){public void onClick(View v){
 final EditText t=new EditText(Desk.this);t.setText(ip);t.setHint("192.168.0.10");
 new AlertDialog.Builder(Desk.this).setTitle("맥 IPv4 주소").setView(t).setNegativeButton("취소",null).setPositiveButton("저장 및 갱신",new DialogInterface.OnClickListener(){public void onClick(DialogInterface d,int k){
 String s=t.getText().toString().trim();
 if(!s.matches("[0-9]{1,3}([.][0-9]{1,3}){3}")){Toast.makeText(Desk.this,"IPv4 주소 확인",0).show();return;}
 ip=s;getPreferences(0).edit().putString("ip",ip).apply();h.removeCallbacks(fetch);fetch.run();
 }}).show();
 }});
 }}
