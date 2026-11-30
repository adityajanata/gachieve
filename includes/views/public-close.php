<?php

declare(strict_types=1);

/** @var string $pageScript File in assets/js/tracker/, without extension */
?>
    </main>

    <?php require __DIR__ . '/footer.php'; ?>
</div>
<script type="module" src="assets/js/tracker/<?= htmlspecialchars($pageScript, ENT_QUOTES, 'UTF-8') ?>.js"></script>
</body>
</html>
