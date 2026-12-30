;;; tohi-mode.el --- TOHI# editing and Eglot support -*- lexical-binding: t; -*-

;; Version: 15.0.0
;; Package-Requires: ((emacs "27.1"))
;; URL: https://tohi-82x.pages.dev/tools/
;; SPDX-License-Identifier: MIT
;;; Commentary:
;; Load this file, visit a .tohi file, then use M-x eglot with tohi-lsp on PATH.
;;; Code:
(require 'compile)
(defvar eglot-server-programs)
(defvar tohi-mode-syntax-table
  (let ((table (make-syntax-table)))
    (modify-syntax-entry ?_ "w" table)
    (modify-syntax-entry ?# "<" table)
    (modify-syntax-entry ?\n ">" table)
    (modify-syntax-entry ?' "\"" table)
    table))

(defconst tohi--font-lock
  (list
   '("^[ \t]*\\(?:NOTE\\_>\\|//\\).*" . font-lock-comment-face)
   '("\\_<\\(?:TEACH\\|سوي\\|دالة\\)\\_>[ \t]+\\([[:word:]_$]+\\)" 1 font-lock-function-name-face)
   (cons (regexp-opt
          '("SAY" "REMEMBER" "LET" "SWEAR" "IF" "THEN" "ELSE" "OTHERWISE"
            "DO" "REPEAT" "TIMES" "WHILE" "MARCH" "TEACH" "ENOUGH" "USE" "ASSERT"
            "CANVAS" "DRAW" "BACKGROUND" "EVERY" "FRAME" "GIVE" "BACK" "IS" "BE"
            "خلي" "دع" "ثابت" "اطبع" "گول" "كول" "احچي" "اذا" "إذا" "وإلا"
            "طالما" "كرر" "بس" "خلص" "نهاية" "لف" "سوي" "رجع" "دالة" "أرجع"
            "استخدم" "استعمل" "جيب" "تأكد" "تحقق" "لوحة" "خلفية" "دائرة" "قوس" "خط")
          'symbols) 'font-lock-keyword-face)
   '("\\_<[A-Z][A-Z_]+\\_>" . font-lock-builtin-face)
   '("\\_<[0-9٠-٩۰-۹]+\\(?:[.٫][0-9٠-٩۰-۹]+\\)?" . font-lock-constant-face)))

(defconst tohi--open
  "\\(?:IF\\|ELSE\\|WHILE\\|TEACH\\|MEMO TEACH\\|MARCH\\|REPEAT\\|FOR EACH\\|DO IT AGAIN\\|WHEN\\|EVERY\\|AS LONG AS\\|إذا\\|اذا\\|وإلا\\|لو لا\\|لو اذا\\|كل إطار\\|دالة\\|سوي\\|كرر\\|طالما\\|لف\\)\\(?:[ \t]\\|$\\)")
(defconst tohi--close
  "\\(?:ENOUGH\\|ELSE\\|بس\\|نهاية\\|خلص\\|وإلا\\|لو لا\\|لو اذا\\)\\(?:[ \t]\\|$\\)")

(defun tohi-indent-line ()
  "Indent a TOHI# statement relative to the previous statement."
  (interactive)
  (let ((offset (- (point) (line-beginning-position))) (depth 0))
    (save-excursion
      (back-to-indentation)
      (when (looking-at-p tohi--close) (setq depth -2))
      (when (= (forward-line -1) 0)
        (back-to-indentation)
        (setq depth (+ depth (current-indentation)))
        (when (and (looking-at-p tohi--open)
                   (not (looking-at-p ".*\\(?:[ \t]THEN[ \t]\\|[ \t]يلا[ \t]\\|)[ \t]*=\\)")))
          (setq depth (+ depth 2)))))
    (indent-line-to (max 0 depth))
    (when (> offset (current-indentation)) (move-to-column offset))))

(defun tohi--command (action)
  (unless (and buffer-file-name (not (buffer-modified-p)))
    (user-error "Save the .tohi file first"))
  (unless (executable-find "tohi") (user-error "Install the TOHI# CLI on PATH"))
  (compilation-start (concat "tohi " action " " (shell-quote-argument buffer-file-name))))

(defun tohi-check () "Check the current file." (interactive) (tohi--command "check"))
(defun tohi-check-native () "Check Linux export without a file." (interactive) (tohi--command "check --native"))
(defun tohi-run () "Run a trusted TOHI# program." (interactive) (tohi--command "run"))
(defun tohi-build () "Generate a Linux x86-64 executable." (interactive) (tohi--command "build"))

(defvar tohi-mode-map
  (let ((map (make-sparse-keymap)))
    (define-key map (kbd "C-c C-c") #'tohi-check)
    (define-key map (kbd "C-c C-n") #'tohi-check-native)
    (define-key map (kbd "C-c C-r") #'tohi-run)
    (define-key map (kbd "C-c C-b") #'tohi-build)
    map))

;;;###autoload
(define-derived-mode tohi-mode prog-mode "TOHI#"
  "Major mode for TOHI# programs."
  (setq-local font-lock-defaults '(tohi--font-lock))
  (setq-local indent-line-function #'tohi-indent-line)
  (setq-local indent-tabs-mode nil)
  (setq-local comment-start "# ")
  (setq-local comment-end ""))

;;;###autoload
(add-to-list 'auto-mode-alist '("\\.tohi\\'" . tohi-mode))
(with-eval-after-load 'eglot
  (add-to-list 'eglot-server-programs '(tohi-mode . ("tohi-lsp"))))
(provide 'tohi-mode)
;;; tohi-mode.el ends here
