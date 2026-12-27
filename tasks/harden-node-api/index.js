const express = require("express");
const app = express();
const port = 8000;

app.get("/", (req, res) => {
	res.send("Hello World!");
});

app.get("/health", (req, res) => {
	res.status(200).json({
		status: "OK",
	});
});

app.listen(port, () => {
	console.log(`app listening on port ${port}`);
});
