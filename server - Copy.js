const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.static("public"));

/* ========================= FILE PATHS ========================= */

const DATA_DIR = path.join(__dirname, "data");

const USERS_FILE = path.join(DATA_DIR, "users.json");
const MENU_FILE = path.join(DATA_DIR, "menu.json");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const INVENTORY_FILE = path.join(DATA_DIR, "inventory.json");
const POS_FILE = path.join(DATA_DIR, "pos.json");
const LOGS_FILE = path.join(DATA_DIR, "logs.json");

/* ========================= CREATE DATA FOLDER + FILES ========================= */

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR);
}

function ensureFile(file, defaultValue) {
    if (!fs.existsSync(file)) {
        fs.writeFileSync(file, JSON.stringify(defaultValue, null, 2));
    }
}

ensureFile(INVENTORY_FILE, []);
ensureFile(USERS_FILE, []);
ensureFile(MENU_FILE, []);
ensureFile(ORDERS_FILE, []);
ensureFile(LOGS_FILE, []);
ensureFile(POS_FILE, { orderNumber: 1 });

/* ========================= HELPERS ========================= */

function read(file) {
    try {
        return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (err) {
        return [];
    }
}

function write(file, data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

/* ========================= USERS ========================= */

app.get("/cashiers", (req, res) => {
    res.json(read(USERS_FILE));
});

app.post("/save-cashiers", (req, res) => {
    write(USERS_FILE, req.body);
    res.json({ success: true });
});

/* ========================= MENU ========================= */

app.get("/menu", (req, res) => {
    res.json(read(MENU_FILE));
});

app.post("/save-menu", (req, res) => {
    write(MENU_FILE, req.body);
    res.json({ success: true });
});

/* ========================= ORDERS ========================= */

app.get("/orders", (req, res) => {
    res.json(read(ORDERS_FILE));
});

app.post("/create-order", (req, res) => {
    const order = req.body;

    /* SAVE ORDER */
    let orders = read(ORDERS_FILE);
    orders.push(order);
    write(ORDERS_FILE, orders);

    /* AUTO DEDUCT STOCK */
    let menus = read(MENU_FILE);

    if (!Array.isArray(menus)) {
        menus = [];
    }

    if (Array.isArray(order.items)) {
        order.items.forEach(item => {
            const menu = menus.find(m =>
                String(m.name).trim().toLowerCase() ===
                String(item.name).trim().toLowerCase()
            );

            if (menu) {
                const currentStock = parseInt(menu.stock || 0);
                const qty = parseInt(item.qty || 1);
                menu.stock = Math.max(0, currentStock - qty);
            }
        });

        write(MENU_FILE, menus);
    }

    res.json({ success: true });
});

app.post("/save-orders", (req, res) => {
    write(ORDERS_FILE, req.body);
    res.json({ success: true });
});

/* ========================= CHANGE GIVEN STATUS (NEW FEATURE) ========================= */

app.post("/change-given", (req, res) => {
    const { id } = req.body;

    let orders = read(ORDERS_FILE);

    orders = orders.map(order => {
        if (String(order.id) === String(id)) {
            order.changeGiven = true;
        }
        return order;
    });

    write(ORDERS_FILE, orders);

    res.json({ success: true });
});

/* ========================= POS ========================= */

app.get("/pos", (req, res) => {
    res.json(read(POS_FILE));
});

app.post("/save-pos", (req, res) => {
    write(POS_FILE, req.body);
    res.json({ success: true });
});

/* ========================= LOGIN ========================= */

app.post("/login", (req, res) => {
    const { username, password } = req.body;

    const users = read(USERS_FILE);

    const user = users.find(u =>
        u.username === username &&
        u.password === password
    );

    if (user) {
        res.json({ success: true, user });
    } else {
        res.json({ success: false });
    }
});

/* ========================= INVENTORY ========================= */

app.get("/inventory", (req, res) => {
    res.json(read(INVENTORY_FILE));
});

app.post("/save-inventory", (req, res) => {
    write(INVENTORY_FILE, req.body);
    res.json({ success: true });
});

/* ========================= LOGS ========================= */

app.get("/logs", (req, res) => {
    res.json(read(LOGS_FILE));
});

app.post("/add-log", (req, res) => {
    let logs = read(LOGS_FILE);
    logs.push(req.body);
    write(LOGS_FILE, logs);
    res.json({ success: true });
});

app.post("/clear-logs", (req, res) => {
    write(LOGS_FILE, []);
    res.json({ success: true });
});

/* ========================= START SERVER ========================= */

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

app.post("/update-order", (req, res) => {
    let orders = read(ORDERS_FILE);
    let menus = read(MENU_FILE);

    const index = orders.findIndex(
        o => String(o.id) === String(req.body.id)
    );

    if (index === -1) {
        return res.status(404).json({
            success: false,
            message: "Order not found"
        });
    }

    const oldOrder = orders[index];
    const newOrder = req.body;

    /* =========================
       RETURN OLD STOCK
    ========================= */

    if (Array.isArray(oldOrder.items)) {
        oldOrder.items.forEach(item => {
            const menu = menus.find(m =>
                String(m.name).trim().toLowerCase() ===
                String(item.name).trim().toLowerCase()
            );

            if (menu) {
                menu.stock =
                    parseInt(menu.stock || 0) +
                    parseInt(item.qty || 1);
            }
        });
    }

    /* =========================
       DEDUCT NEW STOCK
    ========================= */

    if (Array.isArray(newOrder.items)) {
        for (const item of newOrder.items) {
            const menu = menus.find(m =>
                String(m.name).trim().toLowerCase() ===
                String(item.name).trim().toLowerCase()
            );

            if (!menu) continue;

            const stock = parseInt(menu.stock || 0);
            const qty = parseInt(item.qty || 1);

            if (stock < qty) {
                return res.status(400).json({
                    success: false,
                    message: `${item.name} insufficient stock`
                });
            }

            menu.stock = stock - qty;
        }
    }

    /* SAVE */

    orders[index] = newOrder;

    write(ORDERS_FILE, orders);
    write(MENU_FILE, menus);

    res.json({ success: true });
});