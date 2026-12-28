// Faz o Node entender os imports do projeto nos testes, sem instalar nada:
// "@/lib/x" vira o arquivo do projeto, "./x" ganha o ".js" e os arquivos de lib/ são lidos como módulos.
import { register } from 'node:module';
register(new URL('./ganchos.mjs', import.meta.url));
