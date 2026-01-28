### Główny problem

Użytkownicy potrafią opisać swoje preferencje podróży w języku naturalnym, ale systemy planowania tras wymagają sztywnych, ręcznie wprowadzanych danych. Brakuje prostego mechanizmu, który **mapuje nieustrukturyzowaną intencję użytkownika na twarde ograniczenia domenowe** i generuje spójny plan trasy.

---

### Najmniejszy zestaw funkcjonalności

* Logowanie i zarządzanie kontem użytkownika
* Wprowadzanie opisu podróży w języku naturalnym (np. zainteresowania, region, liczba dni)
* Ekstrakcja intencji użytkownika do struktury danych przy użyciu LLM (kontrolowany JSON)
* Deterministyczne generowanie propozycji tras na podstawie:

  * zakresu dat
  * tematyki (np. drewniane kościoły)
  * regionu (np. Małopolska)
* Prosta baza punktów POI (statyczna, predefiniowana)
* Walidacja wygenerowanej trasy względem ograniczeń (liczba dni, dystans, region)
* Generowanie opisu trasy dzień po dniu przy użyciu LLM
* Przeglądanie wygenerowanych tras (read-only)

---

### Co NIE wchodzi w zakres MVP

* Integracje z mapami (Google Maps, routing drogowy)
* Dynamiczne przeliczanie czasu przejazdów
* Rezerwacje noclegów, atrakcji lub transportu
* Personalizacja użytkownika oparta o historię
* Edycja tras przez użytkownika
* Aplikacje mobilne
* Integracje z realnymi systemami pogodowymi (dane mockowane lub uproszczone)

---

### Kryteria sukcesu

* 90% opisów użytkownika jest poprawnie mapowanych na strukturę danych bez ręcznej korekty
* Wszystkie wygenerowane trasy spełniają zadane ograniczenia domenowe
* Brak błędów logicznych wykrywanych przez testy (np. przekroczenie liczby dni, regionu)
* Co najmniej jeden pełny przepływ e2e (opis → trasa → opis dzienny) pokryty testem automatycznym
