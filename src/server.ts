import app from "./app";

const PORT = 3000;

const main = async ()=>{
app.listen(PORT, () => {

  console.log(`Example app listening on port ${PORT}`)
})
}

main();