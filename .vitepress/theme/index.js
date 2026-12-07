import Layout from "./Layout.vue";
import ArchiveFinder from "./ArchiveFinder.vue";
import RecordDossier from "./RecordDossier.vue";
import TypePage from "./TypePage.vue";
import StatusBoard from "./StatusBoard.vue";
import RevisionLog from "./RevisionLog.vue";
import CatalogLink from "./CatalogLink.vue";
import "./custom.css";
import "./footer.css";
export default {
  Layout,
  enhanceApp({ app }) {
    Object.entries({
      ArchiveFinder,
      RecordDossier,
      TypePage,
      StatusBoard,
      RevisionLog,
      CatalogLink,
    }).forEach(([name, component]) => app.component(name, component));
  },
};
