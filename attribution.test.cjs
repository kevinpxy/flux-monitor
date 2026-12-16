const assert=require("node:assert/strict")
const {identify,ports}=require("./attribution.cjs")
const map=ports("p42\ncPython\nn127.0.0.1:27895\nn127.0.0.1:5001->127.0.0.1:27894\np43\ncagy\nn127.0.0.1:5002->127.0.0.1:7897")
const check=(port,host,process="",sourceIP="127.0.0.1")=>identify({sourceIP,sourcePort:port,host,process,network:"tcp"},map)
assert.equal(check(5002,"chatgpt.com","Chrome"),"Chrome")
assert.equal(check(5002,"chatgpt.com"),"agy")
assert.equal(check(5001,"ws.chatgpt.com"),"ChatGPT（域名推断）")
assert.equal(check(5002,"api3.cursor.sh","","10.0.0.1"),"Cursor（域名推断）")
assert.equal(check(5003,"fakechatgpt.com"),"")
assert.equal(check(5003,"daily-cloudcode-pa.googleapis.com"),"Google AI（域名推断）")
assert.equal(check(5003,"cli-chat-proxy.grok.com"),"Grok（域名推断）")

const {DatabaseSync}=require('node:sqlite')
const {migrate}=require('./attribution.cjs')
const db=new DatabaseSync(':memory:')
db.exec(`CREATE TABLE usage(day TEXT,h INTEGER,app TEXT,host TEXT,up INTEGER,down INTEGER,PRIMARY KEY(day,h,app,host));
 INSERT INTO usage VALUES
 ('d',1,'未知应用','chatgpt.com',4,7),('d',1,'ChatGPT（域名推断）','chatgpt.com',3,2),
 ('d',2,'未知应用','chatgpt.com',8,1),('d',1,'未知应用','other.org',1,2),
 ('d',1,'Chrome','chatgpt.com',5,6)`)
const rows=()=>db.prepare('SELECT * FROM usage ORDER BY h,app').all()
const before=rows()
db.exec("CREATE TRIGGER fail BEFORE DELETE ON usage BEGIN SELECT RAISE(ABORT,'blocked'); END")
assert.throws(()=>migrate(db),/blocked/)
assert.deepEqual(rows(),before)
db.exec('DROP TRIGGER fail')
migrate(db)
assert.deepEqual(rows().map(r=>[r.h,r.app,r.up,r.down]),[
 [1,'ChatGPT（域名推断）',7,9],[1,'Chrome',5,6],[1,'未知应用',1,2],[2,'ChatGPT（域名推断）',8,1]
])
db.exec("INSERT INTO usage VALUES ('d',3,'未知应用','chatgpt.com',1,1)")
const after=rows()
migrate(db)
assert.deepEqual(rows(),after)
db.close()
