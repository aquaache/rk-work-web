# RK Work El Jadida — Storefront, Caisse POS & ERP Suite

Plateforme unifiée dédiée à **RK Work SARL AU** (El Jadida, Maroc — Direction : **Ayoub Kouza**) réunissant :

1. **Boutique B2B / B2C (`/`, `/boutique`, `/produit/[slug]`)** : catalogue nettoyé de `356` références vérifiées issues de `rk-work.ma` (`0` fiche à `0 DH`, `0` balise `[vc_row]`, marques normalisées), affichage dynamique **TTC / HT (TVA 20%)**, recherche globale `Ctrl+K`, panier avec **Devis Proforma B2B (ICE)** synchronisé vers l'ERP et **WhatsApp (`+212 6 62 33 04 08`)**.
2. **Caisse Comptoir Tactile POS (`/pos`)** : encaissement rapide (`Espèces`, `Carte TPE`, `Chèque`, `Virement / Bon Admin`), calcul automatique de monnaie, ticket thermique **80mm** avec en-tête fiscal complet (`RC 13915 / EL JADIDA`, `ICE 001992359000082`, `IF 24946047`, `TP 43000187`, `CNSS 5730058`) et déduction de stock en temps réel.
3. **ERP Commercial, Marchés Publics & Export Sage 100 (`/erp`)** : workflow complet `Devis → Bon de Commande → Bon de Livraison → Facture verrouillée → Avoir`, suivi stock & garanties et export CSV UTF-8 BOM prêt pour **Sage 100 Comptabilité** (partie double équilibrée `411100 / 711100 / 445500`).
4. **Diagnostic Avant / Après (`/audit`, hors menu, non indexé)** : comparatif factuel des anomalies constatées en direct sur `rk-work.ma` (`37` fiches à `0 DH`, numéro `(064) 332-1233`, catégorie `Equipement de bureau: 0 products`, page `/shipping` en anglais, balises `[vc_row]`).

## Déploiement Vercel

```bash
npm install
npm run typecheck
npm test
npx vercel deploy --prod
```

`vercel.json` fixe le framework Next.js, la région `cdg1` (Paris) et le cache des images. Les en-têtes de sécurité sont dans `next.config.ts`. Node 24. Aucune variable d'environnement ni base externe.

