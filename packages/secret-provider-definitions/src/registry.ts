import { makeSecretProviderDefinitionRegistry } from "@nexuscode/secret-provider-core/shared/definition";
import * as OnePassword from "@nexuscode/secret-provider-onepassword/shared/definition";

export const builtInSecretProviderDefinitions = makeSecretProviderDefinitionRegistry([
  OnePassword.definition,
]);
