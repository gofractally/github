// Home injects the common library into app pages. The SDK pins its declarations.
declare module "*/common/common-lib.js" {
  export { clientPlugin } from "@psibase/common-lib";
  export const dock: {open(app: string, path: string): Promise<void>};
}
