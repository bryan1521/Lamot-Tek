const express = require("express");

const path = require("path");

const app = express();

const PORT = 3000;

// JSON SUPPORT

app.use(express.json());

// PUBLIC FOLDER

app.use(

    express.static(

        path.join(__dirname,"public")

    )

);

// DATABASE

let orders = [];

// POS PAGE

app.get("/",(req,res)=>{

    res.sendFile(

        path.join(
            __dirname,
            "public",
            "index.html"
        )

    );

});

// KITCHEN PAGE

app.get("/kitchen",(req,res)=>{

    res.sendFile(

        path.join(
            __dirname,
            "public",
            "kitchen.html"
        )

    );

});

// GET ORDERS

app.get("/data",(req,res)=>{

    res.json({

        orders:orders

    });

});

// CREATE ORDER

app.post("/create-order",(req,res)=>{

    try{

        const order = req.body;

        // CHECK ORDER

        if(!order){

            return res.status(400).json({

                success:false,

                message:"NO ORDER"

            });

        }

        // DEFAULT STATUS

        order.status = "PENDING";

        // SAVE

        orders.push(order);

        console.log("NEW ORDER:");

        console.log(order);

        res.json({

            success:true,

            message:"ORDER SAVED"

        });

    }

    catch(error){

        console.log(error);

        res.status(500).json({

            success:false,

            message:"SERVER ERROR"

        });

    }

});

// UPDATE ORDER STATUS

app.post("/order-status",(req,res)=>{

    try{

        const {

            orderId,

            status

        } = req.body;

        const order = orders.find(

            o => o.id == orderId

        );

        if(order){

            order.status = status;

            return res.json({

                success:true

            });

        }

        res.status(404).json({

            success:false,

            message:"ORDER NOT FOUND"

        });

    }

    catch(error){

        console.log(error);

        res.status(500).json({

            success:false,

            message:"SERVER ERROR"

        });

    }

});

// START SERVER

app.listen(PORT,()=>{

    console.log("");

    console.log("SERVER RUNNING");

    console.log("");

    console.log(

        "POS: http://localhost:3000"

    );

    console.log("");

    console.log(

        "KITCHEN: http://localhost:3000/kitchen"

    );

    console.log("");

});