const express = require("express");
const mysql = require("mysql2/promise");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.static("public"));

/* ========================= MYSQL ========================= */

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10
});

/* ========================= USERS ========================= */

app.get("/cashiers", async (req, res) => {

    const [rows] = await db.query(
        "SELECT * FROM users ORDER BY id ASC"
    );

    res.json(rows);

});

app.post("/save-cashiers", async (req, res) => {

    const users = req.body;

    await db.query("DELETE FROM users");

    for (const user of users) {

        await db.query(`
            INSERT INTO users
            (name, username, password)
            VALUES (?, ?, ?)
        `, [
            user.name || "",
            user.username || "",
            user.password || ""
        ]);

    }

    res.json({ success: true });

});

/* ========================= MENU ========================= */

app.get("/menu", async (req, res) => {

    const [rows] = await db.query(
        "SELECT * FROM menu ORDER BY id ASC"
    );

    res.json(rows);

});

app.post("/save-menu", async (req, res) => {

    const menus = req.body;

    await db.query("DELETE FROM menu");

    for (const item of menus) {

        await db.query(`
            INSERT INTO menu
            (
                name,
                price,
                stock,
                category,
                serving,
                alaCarte,
                image
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            item.name || "",
            item.price || 0,
            item.stock || 0,
            item.category || "",
            item.serving || "",
            item.alaCarte ? 1 : 0,
            item.image || ""
        ]);

    }

    res.json({ success: true });

});

/* ========================= ORDERS ========================= */

app.get("/orders", async (req, res) => {

    const [orders] = await db.query(`
        SELECT * FROM orders
        ORDER BY id DESC
    `);

    for (const order of orders) {

        const [items] = await db.query(`
            SELECT * FROM order_items
            WHERE order_id = ?
        `, [order.id]);

        order.items = items;

        order.changeGiven = !!order.change_given;
        order.discountType = order.discount_type;
        order.seniorName = order.senior_name;
        order.seniorId = order.senior_id;
        order.editedAt = order.edited_at;
        order.time = order.order_time;
        order.change = order.change_amount;

    }

    res.json(orders);

});

app.post("/create-order", async (req, res) => {

    const order = req.body;

    await db.query(`
        INSERT INTO orders
        (
            id,
            cash,
            change_amount,
            change_given,
            edited,
            edited_at,
            total,
            cashier,
            status,
            discount_type,
            senior_name,
            senior_id,
            order_time
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        order.id,
        order.cash || 0,
        order.change || 0,
        order.changeGiven ? 1 : 0,
        order.edited ? 1 : 0,
        order.editedAt || null,
        order.total || 0,
        order.cashier || "",
        order.status || "PENDING",
        order.discountType || "",
        order.seniorName || "",
        order.seniorId || "",
        order.time || ""
    ]);

    if (Array.isArray(order.items)) {

        for (const item of order.items) {

            await db.query(`
                INSERT INTO order_items
                (
                    order_id,
                    name,
                    price,
                    qty,
                    rice,
                    type,
                    discounted
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `, [
                order.id,
                item.name || "",
                item.price || 0,
                item.qty || 1,
                item.rice || "",
                item.type || "",
                item.discounted ? 1 : 0
            ]);

            await db.query(`
                UPDATE menu
                SET stock = stock - ?
                WHERE LOWER(name) = LOWER(?)
            `, [
                item.qty || 1,
                item.name
            ]);

        }

    }

    res.json({ success: true });

});

/* ========================= UPDATE ORDER ========================= */

app.post("/update-order", async (req, res) => {

    const newOrder = req.body;

    const [oldOrders] = await db.query(`
        SELECT * FROM orders
        WHERE id = ?
    `, [newOrder.id]);

    if (!oldOrders.length) {

        return res.status(404).json({
            success: false,
            message: "Order not found"
        });

    }

    const [oldItems] = await db.query(`
        SELECT * FROM order_items
        WHERE order_id = ?
    `, [newOrder.id]);

    /* RETURN OLD STOCK */

    for (const item of oldItems) {

        await db.query(`
            UPDATE menu
            SET stock = stock + ?
            WHERE LOWER(name) = LOWER(?)
        `, [
            item.qty || 1,
            item.name
        ]);

    }

    /* CHECK + DEDUCT NEW STOCK */

    if (Array.isArray(newOrder.items)) {

        for (const item of newOrder.items) {

            const [menus] = await db.query(`
                SELECT * FROM menu
                WHERE LOWER(name)=LOWER(?)
            `, [item.name]);

            if (!menus.length) continue;

            const menu = menus[0];

            if (parseInt(menu.stock) < parseInt(item.qty)) {

                return res.status(400).json({
                    success: false,
                    message: `${item.name} insufficient stock`
                });

            }

        }

        for (const item of newOrder.items) {

            await db.query(`
                UPDATE menu
                SET stock = stock - ?
                WHERE LOWER(name)=LOWER(?)
            `, [
                item.qty || 1,
                item.name
            ]);

        }

    }

    /* UPDATE ORDER */

    await db.query(`
        UPDATE orders
        SET
            cash=?,
            change_amount=?,
            change_given=?,
            edited=?,
            edited_at=?,
            total=?,
            cashier=?,
            status=?,
            discount_type=?,
            senior_name=?,
            senior_id=?,
            order_time=?
        WHERE id=?
    `, [
        newOrder.cash || 0,
        newOrder.change || 0,
        newOrder.changeGiven ? 1 : 0,
        newOrder.edited ? 1 : 0,
        newOrder.editedAt || null,
        newOrder.total || 0,
        newOrder.cashier || "",
        newOrder.status || "",
        newOrder.discountType || "",
        newOrder.seniorName || "",
        newOrder.seniorId || "",
        newOrder.time || "",
        newOrder.id
    ]);

    await db.query(`
        DELETE FROM order_items
        WHERE order_id=?
    `, [newOrder.id]);

    if (Array.isArray(newOrder.items)) {

        for (const item of newOrder.items) {

            await db.query(`
                INSERT INTO order_items
                (
                    order_id,
                    name,
                    price,
                    qty,
                    rice,
                    type,
                    discounted
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `, [
                newOrder.id,
                item.name || "",
                item.price || 0,
                item.qty || 1,
                item.rice || "",
                item.type || "",
                item.discounted ? 1 : 0
            ]);

        }

    }

    res.json({ success: true });

});

/* ========================= CHANGE GIVEN ========================= */

app.post("/change-given", async (req, res) => {

    await db.query(`
        UPDATE orders
        SET change_given = 1
        WHERE id = ?
    `, [req.body.id]);

    res.json({ success: true });

});

/* ========================= POS ========================= */

app.get("/pos", async (req, res) => {

    const [rows] = await db.query(`
        SELECT * FROM pos
        WHERE id = 1
    `);

    res.json({
        orderNumber: rows[0].order_number
    });

});

app.post("/save-pos", async (req, res) => {

    await db.query(`
        UPDATE pos
        SET order_number = ?
        WHERE id = 1
    `, [req.body.orderNumber]);

    res.json({ success: true });

});

/* ========================= LOGIN ========================= */

app.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        const [rows] = await db.query(`
            SELECT * 
            FROM users 
            WHERE username = ? 
            AND password = ?
        `, [username, password]);

        if (rows.length) {
            res.json({ success: true, user: rows[0] });
        } else {
            res.json({ success: false });
        }

    } catch (err) {
        console.log("LOGIN ERROR:", err);
        res.status(500).json({
            error: err.message,
            code: err.code
        });
    }
});

/* ========================= INVENTORY ========================= */

app.get("/inventory", async (req, res) => {

    const [rows] = await db.query(`
        SELECT * FROM inventory
    `);

    res.json(rows);

});

app.post("/save-inventory", async (req, res) => {

    const items = req.body;

    await db.query("DELETE FROM inventory");

    for (const item of items) {

        await db.query(`
            INSERT INTO inventory
            (item_name, quantity)
            VALUES (?, ?)
        `, [
            item.item_name || "",
            item.quantity || 0
        ]);

    }

    res.json({ success: true });

});

/* ========================= LOGS ========================= */

app.get("/logs", async (req, res) => {

    const [rows] = await db.query(`
        SELECT * FROM logs
        ORDER BY id DESC
    `);

    res.json(rows);

});

app.post("/add-log", async (req, res) => {

    await db.query(`
        INSERT INTO logs
        (cashier, action, time)
        VALUES (?, ?, ?)
    `, [
        req.body.cashier || "",
        req.body.action || "",
        req.body.time || ""
    ]);

    res.json({ success: true });

});

app.post("/clear-logs", async (req, res) => {

    await db.query(`
        TRUNCATE TABLE logs
    `);

    res.json({ success: true });

});

/* ========================= START SERVER ========================= */

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

app.get("/db-test", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT 1");
        res.json(rows);
    } catch (err) {
        console.log(err);
        res.status(500).json(err);
    }
});
