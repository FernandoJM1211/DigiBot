/** Data admin yang sedang login (dari cookie sesi). */
export default defineEventHandler((event) => {
  const session = requireAdmin(event)
  return { success: true, data: { nama: session.nama, username: session.username } }
})
