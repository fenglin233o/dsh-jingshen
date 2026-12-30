declare module '*.css?raw' {
  const text: string
  export default text
}
declare module '*.ts?raw' {
  const code: string
  export default code
}
