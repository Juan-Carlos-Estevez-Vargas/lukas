import { Redirect } from "expo-router";
import { useSession } from "../src/auth/session";
import { Loading } from "../src/components/ui";

/** La app abre sin pedir cuenta (FIN-417): sin sesión los datos quedan solo en el dispositivo. */
export default function Index() {
  const { state } = useSession();
  if (state.status === "loading") return <Loading />;
  return <Redirect href="/(tabs)" />;
}
