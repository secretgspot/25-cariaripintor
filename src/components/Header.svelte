<script>
	import { getLocale, setLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';

	let locale = $state(getLocale());
</script>

<header>
	<!-- <img
		src="/assets/logo.svg"
		alt={m.logo_alt()}
		class="logo"
		width="60"
		height="80"
		loading="eager"
	/> -->
	<svg
		xmlns="http://www.w3.org/2000/svg"
		fill="none"
		viewBox="0 0 468 624"
		width="60"
		height="80"
		class="logo"
		aria-hidden="true"
	>
		<g clip-path="url(#a)">
			<path
				fill="var(--bg-inverted)"
				style="opacity: 0.6"
				d="M369.3 481.1c45-.5 83.7-29.9 93.7-73.9 7.3-31.9 2.9-64.7 2.3-97.2 0-8.1.1-16.2.1-24.3.3-39.5.2-79 1-118.5.2-11.4-4.3-18.5-13.5-24.5-20.1-13-39.6-27.1-59.9-39.8-8.7-5.4-50.2-34.3-50.2-34.3-33.2-22.1-64.5-42.5-95.2-63.5-10.2-6.9-19-6.7-28.8-.1C150.1 51.4 81.3 97.6 12.4 143.7 3.6 149.6 0 156.6 0 167.3c.4 72.5 0 145.1.3 217.6.2 46.5 33.3 85.2 79 93.8 23.9 4.5 47.9 1.7 71.9 2.2 22.382.499 22.4.1 23.398-22.547l.002-.053c.1-2.5-.1-5 .2-7.5 1-7.2-2-9.4-9.2-9.2-20.5.4-41.1.1-61.6.1-41.1-.1-64.5-23.1-64.6-63.8-.1-64.6.2-129.1-.2-193.7-.1-8.6 2.9-13.2 9.8-17.8C108 127 166.9 87.5 225.5 47.7c5.7-3.8 9.5-4.1 15.5 0 59.1 40.1 118.4 80 177.9 119.6 6.3 4.2 8.3 8.4 8.3 15.6-.3 66.6 0 133.1-.2 199.7-.1 33.8-24.4 58.4-58.3 59.1-18.5.4-37 .1-55.5.1-24.3 0-24.3 0-20.6 24 .3.9.5 1.899.7 2.899v.001c0 9.8 4.2 13.2 14.5 12.7 20.4-1 41-.1 61.5-.3"
			/>
			<path
				fill="url(#b)"
				stroke="url(#c)"
				stroke-width="6"
				d="m354.185 320.209-13.697 18.624a5.91 5.91 0 0 1-4.98 2.153c-22.164-1.52-57.527-16.089-57.527-16.089l-34.242-11.402c-2.491-.887-4.981-1.901-7.471-3.167-.997-.634-2.366-.634-3.362 0-2.366 1.14-4.857 2.153-7.471 3.167l-34.367 11.402s-35.487 14.569-57.527 16.089a5.91 5.91 0 0 1-4.981-2.153l-13.696-18.624c-2.117-2.787-.125-6.588 3.611-7.094 13.572-1.901 26.273-4.814 31.253-10.262l54.663-57.771c1.37-1.393 1.619-3.42.623-5.067-.125-.254-.374-.507-.623-.76l-53.293-56.884c-4.981-5.321-18.428-8.361-31.627-10.135-3.86-.507-5.853-4.307-3.736-7.095l13.697-18.75a5.91 5.91 0 0 1 4.981-2.153l88.905 31.672c-.125-.633-.125-1.14-.125-1.774v-4.687c0-3.928-1.992-7.475-5.105-9.629l-41.713-27.745c-5.977-3.674-8.965-11.528-10.335-19.51-.747-4.307 1.37-8.741 5.354-10.642l2.242-1.013c4.856-2.28 10.459-.127 12.7 4.814.125.253.249.507.249.76.374 1.14.872 2.281 1.495 3.294 1.369 2.534 3.86 4.308 6.599 4.814l36.857 6.715c.623.127 1.37.127 1.992.127h2.242c.622 0 1.369 0 1.992-.127l36.857-6.715c2.739-.506 5.23-2.28 6.599-4.814.623-1.013 1.121-2.154 1.494-3.294 1.868-5.067 7.347-7.601 12.328-5.828l.622.254 2.242 1.013c3.984 1.901 6.101 6.208 5.354 10.642-1.494 7.982-4.483 15.963-10.335 19.51L251.21 159.82c-3.238 2.154-5.106 5.701-5.106 9.629v4.814c0 .633 0 1.14-.124 1.774l88.905-31.673a5.91 5.91 0 0 1 4.981 2.154l13.697 18.75c2.116 2.914.124 6.588-3.736 7.095-13.199 1.773-26.647 4.814-31.627 10.135l-53.293 56.883c-.25.254-.499.507-.623.761-.996 1.647-.747 3.674.623 5.067l54.662 57.771c5.106 5.321 17.806 8.234 31.254 10.261 3.487.38 5.354 4.181 3.362 6.968Z"
			/>
			<path
				fill="url(#d)"
				fill-rule="evenodd"
				d="M396.261 354c-.655 20.242-1.914 33.146-3.862 40.788-.629 3.228-1.746 6.401-4.099 9.412-4.8 6.912-10.1 7.599-22.8 7.65-23.6.101-47.101 0-70.601.05-22.199.102-32.299 10.301-33.299 33.201-1.2 26.299 5.8 51.5 10.2 77 2.4 14.299 4.5 28.599 6.4 42.899 1.1 8-.4 15.9-3.1 23.5-8.1 23.1-26 37.2-44.6 35.4-20-1.9-38.6-21.6-41.5-44.9-3-23.8 3.599-46.6 7.899-69.6 3.9-21.099 8.601-42.1 7.701-63.799-1.1-23.7-10.8-33.65-34.3-33.701-22.5-.05-45 0-67.5-.05-18.617-.042-26.74-6.954-28.895-15.691-2.124-6.641-3.31-20.312-3.73-42.159zM232.8 545.5c-11.1.4-21.7 15-21.8 30.2-.2 16.2 10.8 31 22.6 30.7 11.3-.2 21.5-14.4 21.7-30.1.2-15.9-11-31.2-22.5-30.8"
				clip-rule="evenodd"
			/>
		</g>
		<defs>
			<linearGradient
				id="b"
				x1="114"
				x2="350.69"
				y1="341"
				y2="95.838"
				gradientUnits="userSpaceOnUse"
			>
				<stop stop-color="#c49a2f" />
				<stop offset=".12" stop-color="#b1872d" />
				<stop offset=".3" stop-color="#faf394" />
				<stop offset=".38" stop-color="#e5d06d" />
				<stop offset=".5" stop-color="#c49a2f" />
				<stop offset=".52" stop-color="#ceaa41" />
				<stop offset=".57" stop-color="#e1ca65" />
				<stop offset=".62" stop-color="#efe07f" />
				<stop offset=".67" stop-color="#f7ee8f" />
				<stop offset=".7" stop-color="#faf394" />
				<stop offset=".88" stop-color="#b1872d" />
				<stop offset="1" stop-color="#c49a2f" />
			</linearGradient>
			<linearGradient
				id="c"
				x1="114"
				x2="359.059"
				y1="100"
				y2="336.763"
				gradientUnits="userSpaceOnUse"
			>
				<stop stop-color="#c49a2f" />
				<stop offset=".12" stop-color="#b1872d" />
				<stop offset=".3" stop-color="#faf394" />
				<stop offset=".38" stop-color="#e5d06d" />
				<stop offset=".5" stop-color="#c49a2f" />
				<stop offset=".52" stop-color="#ceaa41" />
				<stop offset=".57" stop-color="#e1ca65" />
				<stop offset=".62" stop-color="#efe07f" />
				<stop offset=".67" stop-color="#f7ee8f" />
				<stop offset=".7" stop-color="#faf394" />
				<stop offset=".88" stop-color="#b1872d" />
				<stop offset="1" stop-color="#c49a2f" />
			</linearGradient>
			<linearGradient
				id="d"
				x1="70"
				x2="396"
				y1="354"
				y2="354"
				gradientUnits="userSpaceOnUse"
			>
				<stop stop-color="#c49a2f" />
				<stop offset=".12" stop-color="#b1872d" />
				<stop offset=".3" stop-color="#faf394" />
				<stop offset=".38" stop-color="#e5d06d" />
				<stop offset=".5" stop-color="#c49a2f" />
				<stop offset=".52" stop-color="#ceaa41" />
				<stop offset=".57" stop-color="#e1ca65" />
				<stop offset=".62" stop-color="#efe07f" />
				<stop offset=".67" stop-color="#f7ee8f" />
				<stop offset=".7" stop-color="#faf394" />
				<stop offset=".88" stop-color="#b1872d" />
				<stop offset="1" stop-color="#c49a2f" />
			</linearGradient>
			<clipPath id="a">
				<path fill="#fff" d="M0 0h467.2v623.8H0z" />
			</clipPath>
		</defs>
	</svg>

	<h1 class="title">Cariari Painter</h1>
	<div class="lang-buttons">
		<button
			type="button"
			onclick={() => setLocale('es')}
			class="lang-button"
			class:active={locale === 'es'}
			aria-pressed={locale === 'es'}
			title="Español"
			aria-label={m.lang_switch_es()}
			id="es"
		>
			<img src="/assets/flag_cr.png" alt="" width="27" height="27" loading="lazy" />
		</button>
		<button
			type="button"
			onclick={() => setLocale('en')}
			class="lang-button"
			class:active={locale === 'en'}
			aria-pressed={locale === 'en'}
			title="English"
			aria-label={m.lang_switch_en()}
			id="en"
		>
			<img src="/assets/flag_usa.png" alt="" width="27" height="27" loading="lazy" />
		</button>
	</div>
</header>

<style>
	header {
		display: flex;
		height: 60px;
		top: 42vh;
		left: 50%;
		z-index: 3;
		position: absolute;
		gap: var(--size-small);
		flex-direction: row;
		align-items: center;
		justify-content: center;
		transform: translateX(-50%);

		/* Tablets and small laptops (769px - 1024px) */
		@media (min-width: 769px) {
			top: 30px;
			left: 30px;
			transform: translateX(0%);
			justify-content: flex-start;
		}
	}
	.logo {
		width: 60px;
		height: auto;
		transition: transform 0.3s ease;
	}

	/* Keeps the page heading available to assistive technology without
	   competing with the hero wordmark visually. */
	.title {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.lang-buttons {
		cursor: default;
		gap: 1ch;
		display: flex;
	}
	.lang-button {
		background: transparent;
		border-radius: 50%;
		width: 40px;
		height: 40px;
		padding: 0;
		border: none;
		cursor: pointer;
		display: grid;
		place-items: center;
		&:hover {
			filter: brightness(1.2);
		}
		/* Draw the selected ring tight around the flag itself instead of
		   around the larger 40px hit area, which left a visible gap. */
		&:global(.active) img {
			outline: 3px solid var(--bg-inverted);
			outline-offset: 1px;
			border-radius: 50%;
		}
	}

	/* Phones: place the CR flag to the left and the US flag to the right of
	   the centred logo instead of stacking everything in a column. */
	@media (max-width: 768px) {
		.lang-buttons {
			display: contents;
		}
		#es {
			order: 1;
		}
		.logo {
			order: 2;
		}
		#en {
			order: 3;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.logo {
			transition: none;
		}
	}
</style>
