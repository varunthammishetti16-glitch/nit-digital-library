const BASE_URL = "http://localhost:5000";

async function postData(url, data) {
    const res = await fetch(BASE_URL + url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });
    return res.json();
}

async function getData(url) {
    const res = await fetch(BASE_URL + url);
    return res.json();
}