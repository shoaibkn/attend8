import { auth } from "./lib/auth"

async function run() {
  try {
    const res = await auth.api.listUsers({ headers: new Headers(), query: {} })
    console.log("Success", res)
  } catch(e) {
    console.error("Error:", e)
  }
}
run()
