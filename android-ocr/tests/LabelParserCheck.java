package it.salastock.ocr;
import java.util.Arrays;
public class LabelParserCheck {
 static void check(String raw,String[] expected){String[] actual=LabelParser.parse(raw);if(!Arrays.equals(actual,expected))throw new AssertionError(Arrays.toString(actual));}
 public static void main(String[] args){
  check("PRODOTTO: Materiale test\nREF: ABC-123\nLOT: L901\nEXP: 2030-05-07",new String[]{"Materiale test","ABC-123","L901","2030-05-07"});
  check("PRODUCT Test product\nREF ZX-456\n(17)301207\n(10)LOT99\nLOT: OTHER",new String[]{"Test product","ZX-456","LOT99","2030-12-07"});
  check("LOT\nEXP: 2030-05-07",new String[]{"","","","2030-05-07"});
  System.out.println("Original OCR field extraction tests passed");
 }
}