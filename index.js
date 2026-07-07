import { configDotenv } from "dotenv"
import express from "express"
configDotenv()

const app = express()
const PORT = process.env.PORT || 3000

app.get("/", (req, res) => {
    res.json({
        message: "Hello from kubernetes",
        service: "Hello Node",
        pod: process.env.POD || "unknown",
        time: new Date().toISOString()
    })
})
app.get("/readyz", (req, res) => {
    res.status(200).send("ready")
})
app.get("/healthz", (req, res) => {
    res.status(200).send("ok")
})

app.listen(PORT, () => {
    console.log("Server is listening on port : ", PORT)
})