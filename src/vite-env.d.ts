declare module "*/README.md" {
  const projects: import("./readme.ts").Project[];
  export default projects;
}
