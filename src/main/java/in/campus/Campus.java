package in.campus;

import java.util.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.regex.Pattern;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@SpringBootApplication
@RestController
public class Campus {
    record Entry(long at,String action,String note,String photo,String audio){}
    record Ticket(String id,String title,String detail,String location,String category,String priority,String photo,
                  String hash,String audio,String status,long created,List<Entry> history){}
    record Command(String id,int version,String action,String note,String photo,String audio,String priority){}
    record Form(String title,String detail,String location,String category,String priority,String photo,String hash,String audio){}
    static final Map<String,String> TEAMS=Map.of("IT & network","IT services","Water & plumbing","Plumbing crew",
        "Teaching equipment","AV support","Power & lighting","Electrical crew","Accessibility","Access team",
        "Cleaning","Housekeeping","General repairs","Facilities desk");
    static final List<String> LEVELS=List.of("Routine","Priority","Urgent");
    final JdbcTemplate db;
    final ObjectMapper json=new ObjectMapper();
    final String staff=System.getenv("STAFF_KEY"),reporter=System.getenv("REPORTER_KEY");
    final RestClient trends=RestClient.create(System.getenv().getOrDefault("TRENDS_URL","http://127.0.0.1:8791"));

    public Campus(JdbcTemplate db){
        if(staff==null||reporter==null||staff.length()<16||reporter.length()<16||staff.equals(reporter))
            throw new IllegalArgumentException("Set two different keys with at least 16 characters each");
        this.db=db;
        db.execute("CREATE TABLE IF NOT EXISTS campus_tickets(id text PRIMARY KEY, created bigint NOT NULL, body jsonb NOT NULL)");
    }
    static void require(boolean ok){if(!ok)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);}
    static boolean equal(String a,String b){
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8),b.getBytes(StandardCharsets.UTF_8));
    }
    String role(String key){
        if(equal(staff,key))return "Staff";
        if(equal(reporter,key))return "Reporter";
        throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }
    static String text(String s,int length){
        require(s!=null&&!s.isBlank()&&s.length()<=length&&s.indexOf(0)<0);
        return s.trim();
    }
    static String media(String s,boolean audio){
        if(s==null||s.isEmpty())return "";
        require(s.length()<=(audio?700000:450000));
        String prefix=audio?"data:audio/(webm|ogg|mp4)(;codecs=[a-zA-Z0-9.]+)?;base64,":"data:image/jpeg;base64,";
        require(Pattern.compile("^"+prefix+"[a-zA-Z0-9+/]+=*$").matcher(s).matches());
        try{
            byte[] bytes=Base64.getDecoder().decode(s.substring(s.indexOf(',')+1));
            require(bytes.length>8&&(audio||((bytes[0]&255)==255&&(bytes[1]&255)==216)));
        }catch(IllegalArgumentException e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST);}
        return s;
    }
    @GetMapping("/")
    ResponseEntity<Void> home(){return ResponseEntity.status(302).header("Location","/index.html?team").build();}
    @PostMapping("/api/board")
    Map<String,Object> board(@RequestHeader("X-Campus-Key") String key){
        String access=role(key);
        var list=db.query("SELECT body::text FROM campus_tickets ORDER BY created DESC",(rs,i)->json.readValue(rs.getString(1),Ticket.class));
        return Map.of("role",access,"rows",list);
    }
    @PostMapping("/api/report")
    Ticket report(@RequestHeader("X-Campus-Key") String key,@RequestBody Form f){
        role(key);
        require(f.category()!=null&&TEAMS.containsKey(f.category())&&f.priority()!=null&&LEVELS.contains(f.priority()));
        String hash=f.hash()==null?"":f.hash();
        require(hash.isEmpty()||hash.matches("[01]{64}"));
        long now=System.currentTimeMillis();
        Ticket t=new Ticket(UUID.randomUUID().toString(),text(f.title(),90),text(f.detail(),1200),text(f.location(),80),
            f.category(),f.priority(),media(f.photo(),false),hash,media(f.audio(),true),"Open",now,
            List.of(new Entry(now,"Reported","Routed to "+TEAMS.get(f.category()),"","")));
        db.update("INSERT INTO campus_tickets VALUES(?,?,?::jsonb)",t.id(),now,json.writeValueAsString(t));
        return t;
    }
    @PostMapping("/api/change")
    @Transactional
    Ticket change(@RequestHeader("X-Campus-Key") String key,@RequestBody Command c){
        String access=role(key),action=text(c.action(),20);
        if(Set.of("Start","Submit repair").contains(action)&&!access.equals("Staff")||
            action.equals("Confirm fix")&&!access.equals("Reporter"))throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        var rows=db.query("SELECT body::text FROM campus_tickets WHERE id=? FOR UPDATE",
                (rs,i)->json.readValue(rs.getString(1),Ticket.class),text(c.id(),40));
        if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        Ticket r=rows.get(0);
        if(r.history().size()!=c.version())throw new ResponseStatusException(HttpStatus.CONFLICT);
        String next=switch(action){
            case "Start" -> {require(r.status().equals("Open"));yield "In progress";}
            case "Submit repair" -> {require(r.status().equals("In progress")&&(r.photo().isEmpty()||c.photo()!=null&&!c.photo().isEmpty()));yield "Verify";}
            case "Confirm fix" -> {require(r.status().equals("Verify"));yield "Resolved";}
            case "Reopen" -> {require(Set.of("Verify","Resolved").contains(r.status()));yield "Open";}
            case "Link report" -> {require(!r.status().equals("Resolved"));yield r.status();}
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        };
        String priority=r.priority();
        if(action.equals("Link report")){
            require(c.priority()!=null&&LEVELS.contains(c.priority()));
            if(LEVELS.indexOf(c.priority())>LEVELS.indexOf(priority))priority=c.priority();
        }
        var entries=new ArrayList<>(r.history());
        entries.add(new Entry(System.currentTimeMillis(),action,action.equals("Start")?"Team accepted the report.":text(c.note(),1400),
                media(c.photo(),false),media(c.audio(),true)));
        Ticket updated=new Ticket(r.id(),r.title(),r.detail(),r.location(),r.category(),priority,r.photo(),r.hash(),r.audio(),next,r.created(),entries);
        db.update("UPDATE campus_tickets SET body=?::jsonb WHERE id=?",json.writeValueAsString(updated),r.id());
        return updated;
    }
    @PostMapping("/api/forecast")
    Object forecast(@RequestHeader("X-Campus-Key") String key){
        role(key);
        var values=db.queryForList("SELECT body->>'category' AS category, count(*) AS total FROM campus_tickets WHERE created>=? GROUP BY 1",
                System.currentTimeMillis()-2592000000L);
        try{return trends.post().uri("/forecast").body(values).retrieve().body(Object.class);}
        catch(Exception e){throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);}
    }
    public static void main(String[] args){SpringApplication.run(Campus.class,args);}
}
