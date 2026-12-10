# PROMA Jacek Daniel: żurawie słupowe (demo strony)

Strona pokazowa dla **PROMA Jacek Daniel Sp. z o.o.** (Poznań): żurawie słupowe, prowadnice, trójnogi, wciągarki bramowe i osprzęt do biogazowni.
Źródło treści, zdjęć i logo: https://promajacekdanielspolka.pl/

## Efekt wow: przekrój przepompowni 3D

Brief mówił o „spacerze 3D po mieszkaniu”, ale PROMA nie sprzedaje mieszkań. W tej branży klient nie musi oglądać pomieszczeń. Musi zobaczyć, jak wyciąga pompę ze studni. Dlatego hero to **realistyczny przekrój przepompowni w 3D** z konfiguratorem:

- Studnia jest pokazana w przekroju gruntu: woda, prowadnice, stopa sprzęgająca, pływaki, szafka sterownicza i wywiewka.
- **Przytrzymaj, aby wyciągnąć pompę.** Pompa jedzie po prowadnicach, ramię żurawia obraca się i odstawia ją na płytę. Korbka i nawinięta lina kręcą się razem z ruchem.
- **Puść przycisk**, a ładunek staje w miejscu. To pokazuje główny argument sprzedażowy, czyli samohamowną wciągarkę.
- Konfigurator zmienia model na żywo:
  - typ (stały, przenośny, trójnóg);
  - udźwig 150–650 kg (słup grubieje, przy 400 kg i więcej pojawia się zastrzał);
  - wysięg 600–1200 mm;
  - materiał (ocynk, AISI 304, AISI 316), zmieniany „przejazdem” od dołu do góry;
  - głębokość studni 2–6 m.
- Obraca się go przeciąganiem, z pędem i miękkim oporem na krańcach. Na telefonie przeciąganie obraca model tylko w poziomie, a strona dalej się przewija.
- Kropki „+” opisują części: wciągarkę, kielich, prowadnice i krążek.

## Układ strony

1. **Hero:** przekrój 3D z konfiguratorem, podsumowanie modelu i przycisk „Wyceń tę konfigurację”.
2. **Realizacje:** karuzela 10 zdjęć (przeciąganie z pędem) z podglądem pełnoekranowym.
3. **Co robimy:** 6 grup produktów oraz **Jak działamy** w 4 krokach.
4. **Opinie klientów**
5. **FAQ:** 7 pytań.
6. **Zakończenie:** „Pokaż nam studnię. Resztę dobierzemy.”
7. **Stopka:** 3 telefony, e-mail, adres i mapa.

Dwa CTA powtarzają się w każdej sekcji: **601 568 161** i **„Wyceń żuraw”**. Na telefonie jest też dolny pasek CTA. Widżet WhatsApp ma gotową wiadomość, do której dołącza się konfiguracja z hero.

## Co jest prawdziwe, a co poglądowe

| Element | Źródło |
| --- | --- |
| Logo, zdjęcia, nazwy produktów, materiały, dane kontaktowe | strona promajacekdanielspolka.pl |
| Parametry (150–650 kg, wysięg, prowadnice do 6/12 m, bez UDT, CE) | oferta na stronie, **do potwierdzenia z klientem** |
| **4 opinie klientów** | **wymyślone: firma nie ma opinii w sieci; do podmiany** |
| **Podpisy realizacji (miejsce, model, materiał)** | **poglądowe: strona „Realizacje” jest pusta; zdjęcia są prawdziwe** |
| **„Wycena w 24 h”, „2–3 tygodnie”, „20+ lat”, „najcięższa część 12/18/25 kg”** | **założenia do potwierdzenia** |
| Model 3D | poglądowy, z proporcjami ze zdjęć i opisów oferty |
| Formularz wyceny | demo: nic nie wysyła |

## Uruchomienie

Otwórz `index.html` w przeglądarce. Strona działa też z dysku (`file://`). Model 3D pobiera three.js 0.160 z jsDelivr, więc wymaga internetu. Bez internetu albo bez WebGL pokazuje zdjęcie żurawia.

## Pliki

- `index.html`: strona
- `assets/css/style.css`: style (Archivo, granat #3B689C i grafit #222 na bieli)
- `assets/js/crane3d.js`: scena 3D (three.js: cienie, odbicia, szczotkowana stal z anizotropią, sprężyny kamery, fizyka wahania pompy)
- `assets/js/scene-tex.js`: tekstury sceny (beton, grunt, trawa, woda, stal) wbudowane jako dane, żeby działały z dysku
- `assets/js/main.js`: konfigurator, karuzela, podgląd zdjęć, FAQ, WhatsApp, formularz wyceny, pasek CTA i zdarzenia `dataLayer`
- `assets/img/`: zdjęcia i logo ze strony firmy (WebP)

## Analityka

Strona wysyła zdarzenia do `window.dataLayer` (GTM):

- `generate_lead`, `lead_open`, `lead_step2`
- `whatsapp_open`
- `configurator_change`, `configurator_lift`, `configurator_lift_done`, `configurator_hotspot`
- `faq_open`, `view_realizacja`
- `phone_click`, `whatsapp_click`, `email_click`, `map_click` (atrybut `data-ev`, z miejscem kliknięcia w `location`)

## Przed publikacją

- Podmień opinie na prawdziwe (`index.html`, sekcja `#opinie`).
- Potwierdź parametry, terminy i podpisy realizacji.
- Podłącz formularz do poczty lub CRM (`main.js`, obsługa `submit`).
