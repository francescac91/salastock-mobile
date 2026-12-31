package it.salastock.ocr;
import java.util.regex.*;
/** Same extraction rules as the original SalaStock OCR standalone, commit 6422cd0. */
public final class LabelParser {
 private LabelParser(){}
 static String match(String s,String p){Matcher m=Pattern.compile(p,Pattern.CASE_INSENSITIVE|Pattern.MULTILINE).matcher(s);return m.find()?m.group(1):"";}
 public static String[] parse(String t){
 String ref=match(t,"\\bREF[ \\t:=|\\]]*([A-Z0-9][A-Z0-9./-]{2,})");String a=match(t,"\\(10\\)[ \\t]*([A-Z0-9./-]{2,20})");if(a.isEmpty())a=match(t,"\\bLOT[ \\t:=|\\]]+([A-Z0-9][A-Z0-9./-]{2,})");String lot=a;String expiry="";String d=match(t,"\\(17\\)\\s*(\\d{6})");if(d.length()==6)expiry="20"+d.substring(0,2)+"-"+d.substring(2,4)+"-"+d.substring(4);else expiry=match(t,"(?:EXP|EXPIRY|SCADENZA)[ \\t:]*((?:20)\\d{2}-\\d{2}-\\d{2})");String name=match(t,"(?:PRODUCT|PRODOTTO|DESCRIPTION|DESCRIZIONE)[ \\t:]+([^\\r\\n]+)");if(name.length()==0)name=match(t,"^\\s*([A-Z][A-Z0-9 -]{3,40})[™®]");
 return new String[]{name,ref,lot,expiry};
 }
}
