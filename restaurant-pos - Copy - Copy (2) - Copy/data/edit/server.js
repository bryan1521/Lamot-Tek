const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.static("public"));

const USERS_FILE = path.join(__dirname,"data/users.json");
const MENU_FILE = path.join(__dirname,"data/menu.json");
const ORDERS_FILE = path.join(__dirname,"data/orders.json");
const POS_FILE = path.join(__dirname,"data/pos.json");
const LOGS_FILE = path.join(__dirname,"data/logs.json");
/* CREATE FILES */

if(!fs.existsSync("data")){
fs.mkdirSync("data");
}

if(!fs.existsSync(USERS_FILE))
fs.writeFileSync(USERS_FILE,"[]");

if(!fs.existsSync(MENU_FILE))
fs.writeFileSync(MENU_FILE,"[]");

if(!fs.existsSync(ORDERS_FILE))
fs.writeFileSync(ORDERS_FILE,"[]");

if(!fs.existsSync(POS_FILE))
fs.writeFileSync(POS_FILE,JSON.stringify({
orderNumber:1
},null,2));

if(!fs.existsSync(LOGS_FILE))
fs.writeFileSync(LOGS_FILE,"[]");

function read(file){
return JSON.parse(fs.readFileSync(file,"utf8"));
}

function write(file,data){
fs.writeFileSync(file,JSON.stringify(data,null,2));
}

/* USERS */

app.get("/cashiers",(req,res)=>{
res.json(read(USERS_FILE));
});

app.post("/save-cashiers",(req,res)=>{
write(USERS_FILE,req.body);
res.json({success:true});
});

/* MENU */

app.get("/menu",(req,res)=>{
res.json(read(MENU_FILE));
});

app.post("/save-menu",(req,res)=>{
write(MENU_FILE,req.body);
res.json({success:true});
});

/* ORDERS */

app.get("/orders",(req,res)=>{
res.json(read(ORDERS_FILE));
});

app.post("/create-order",(req,res)=>{
let orders = read(ORDERS_FILE);
orders.push(req.body);
write(ORDERS_FILE,orders);
res.json({success:true});
});

app.post("/save-orders",(req,res)=>{
write(ORDERS_FILE,req.body);
res.json({success:true});
});

/* POS */

app.get("/pos",(req,res)=>{
res.json(read(POS_FILE));
});

app.post("/save-pos",(req,res)=>{
write(POS_FILE,req.body);
res.json({success:true});
});

/* LOGIN */

app.post("/login",(req,res)=>{

const {username,password} = req.body;

const users = read(USERS_FILE);

const user = users.find(u =>
u.username === username &&
u.password === password
);

if(user){
res.json({
success:true,
user:user
});
}else{
res.json({
success:false
});
}

});

app.listen(PORT,()=>{
console.log(`Server running at http://localhost:${PORT}`);
});
/* LOGS */

app.get("/logs",(req,res)=>{
res.json(read(LOGS_FILE));
});

app.post("/add-log",(req,res)=>{
let logs = read(LOGS_FILE);
logs.push(req.body);
write(LOGS_FILE,logs);
res.json({success:true});
});

app.post("/clear-logs",(req,res)=>{
write(LOGS_FILE,[]);
res.json({success:true});
});

