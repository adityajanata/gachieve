<?php

declare(strict_types=1);

/**
 * Tracker menu under 1024 px (DESIGN 3.14). Home and Category show where the list is; Studio appears once
 * the session says the user may open it. tracker/bottom-nav.js wires it.
 */
?>
<nav id="trk-bottom-nav" class="trk-bottom-nav" data-i18n-aria="mainNav">
    <button id="trk-nav-home" type="button" class="trk-bottom-item" aria-current="true">
        <i class="ph-fill ph-house" aria-hidden="true"></i>
        <span>Home</span>
    </button>
    <button id="trk-nav-category" type="button" class="trk-bottom-item" aria-haspopup="dialog" disabled>
        <i class="ph ph-squares-four" aria-hidden="true"></i>
        <span>Category</span>
    </button>
    <a id="trk-nav-studio" href="studio/index.php" class="trk-bottom-item" hidden>
        <i class="ph ph-pencil-ruler" aria-hidden="true"></i>
        <span>Studio</span>
    </a>
    <button id="trk-nav-profile" type="button" class="trk-bottom-item" aria-haspopup="dialog">
        <i class="ph ph-user-circle" aria-hidden="true"></i>
        <span>Profile</span>
    </button>
</nav>
