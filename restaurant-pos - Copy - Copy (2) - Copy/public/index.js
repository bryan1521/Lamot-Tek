import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'

// File adapter
const adapter = new JSONFile('db.json')

// Default data
const defaultData = {
  users: []
}

// Create database
const db = new Low(adapter, defaultData)

// Read database
await db.read()

// Ensure data exists
db.data ||= defaultData

// Add sample user
db.data.users.push({
  id: 1,
  name: 'Juan'
})

// Save database
await db.write()

console.log('Saved successfully!')
console.log(db.data)