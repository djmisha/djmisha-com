<?php
/**
 * Shared client-confirmation signature.
 *
 * HTML markup, line breaks, spacing, photo, and links match the previous
 * template. The only copy change is removing " and Team".
 */

require_once __DIR__ . '/layout.php';

function mscfConfirmationSignature(): void
{
    if (!mscfConfirmationIsHtml()) {
        echo "xoxo,\n";
        echo "DJ Misha\n";
        echo "\n";
        echo "🌐 https://djmisha.com\n";
        echo "📸 @djmishasd https://www.instagram.com/djmishasd/\n";
        echo "⭐ Reviews https://maps.google.com/?cid=4588623592185050136\n";
        echo "\n";
        return;
    }

    echo '<p style="margin:24px 0 0;">xoxo,<br>DJ Misha</p>' . "\n\n";
    echo '<img src="https://djmisha.com/images/expert.png" width="125" height="118" alt="DJ Misha" style="display:block;margin:20px 0;border:0;outline:none;" />' . "\n\n";
    echo '<p style="margin:0;">' . "\n";
    echo '🌐 <a href="https://djmisha.com" target="_blank" rel="noopener" style="color:#e44c65;">djmisha.com</a><br>' . "\n";
    echo '📸 <a href="https://www.instagram.com/djmishasd/" target="_blank" rel="noopener" style="color:#e44c65;">@djmishasd</a><br>' . "\n";
    echo '⭐ <a href="https://maps.google.com/?cid=4588623592185050136" target="_blank" rel="noopener" style="color:#e44c65;">Reviews</a>' . "\n";
    echo '</p>' . "\n";
}
