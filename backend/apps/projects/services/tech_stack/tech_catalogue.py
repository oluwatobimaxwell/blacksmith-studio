"""`TechCatalogue` — the technologies we can name, and how a manifest
gives each of them away.

Keyed by a slug the frontend also knows, so a mark can be drawn for the
ones it has one for and a plain chip for the rest. The kind orders the
list: what it is written in, what it is built on, where it keeps its
data, and what helps around it.
"""

from __future__ import annotations

from apps.projects.services.tech_stack.tech import Tech


class TechCatalogue:
    LANGUAGE = 'language'
    FRAMEWORK = 'framework'
    DATABASE = 'database'
    TOOL = 'tool'

    KIND_ORDER = (LANGUAGE, FRAMEWORK, DATABASE, TOOL)

    TECH: dict[str, tuple[str, str]] = {
        'typescript': ('TypeScript', LANGUAGE),
        'javascript': ('JavaScript', LANGUAGE),
        'python': ('Python', LANGUAGE),
        'java': ('Java', LANGUAGE),
        'kotlin': ('Kotlin', LANGUAGE),
        'go': ('Go', LANGUAGE),
        'rust': ('Rust', LANGUAGE),
        'ruby': ('Ruby', LANGUAGE),
        'php': ('PHP', LANGUAGE),
        'dart': ('Dart', LANGUAGE),
        'csharp': ('C#', LANGUAGE),

        'react': ('React', FRAMEWORK),
        'react-native': ('React Native', FRAMEWORK),
        'nextjs': ('Next.js', FRAMEWORK),
        'vue': ('Vue', FRAMEWORK),
        'nuxt': ('Nuxt', FRAMEWORK),
        'svelte': ('Svelte', FRAMEWORK),
        'angular': ('Angular', FRAMEWORK),
        'express': ('Express', FRAMEWORK),
        'nestjs': ('NestJS', FRAMEWORK),
        'fastify': ('Fastify', FRAMEWORK),
        'django': ('Django', FRAMEWORK),
        'fastapi': ('FastAPI', FRAMEWORK),
        'flask': ('Flask', FRAMEWORK),
        'spring': ('Spring Boot', FRAMEWORK),
        'rails': ('Rails', FRAMEWORK),
        'laravel': ('Laravel', FRAMEWORK),
        'gin': ('Gin', FRAMEWORK),
        'flutter': ('Flutter', FRAMEWORK),
        'dotnet': ('.NET', FRAMEWORK),

        'postgres': ('PostgreSQL', DATABASE),
        'mysql': ('MySQL', DATABASE),
        'sqlite': ('SQLite', DATABASE),
        'mongodb': ('MongoDB', DATABASE),
        'redis': ('Redis', DATABASE),

        'vite': ('Vite', TOOL),
        'tailwind': ('Tailwind CSS', TOOL),
        'prisma': ('Prisma', TOOL),
        'sqlalchemy': ('SQLAlchemy', TOOL),
        'celery': ('Celery', TOOL),
        'tanstack-query': ('TanStack Query', TOOL),
        'chakra': ('Chakra UI', TOOL),
        'docker': ('Docker', TOOL),
    }

    #: A manifest's own language, when it has one.
    MANIFEST_LANGUAGE: dict[str, str] = {
        'npm': 'javascript',
        'python': 'python',
        'gradle': 'java',
        'maven': 'java',
        'go': 'go',
        'cargo': 'rust',
        'ruby': 'ruby',
        'composer': 'php',
        'pub': 'dart',
        'dotnet': 'csharp',
    }

    #: Dependency name, as each ecosystem spells it, to what it means.
    DEPENDENCIES: dict[str, dict[str, str]] = {
        'npm': {
            'typescript': 'typescript',
            'react': 'react',
            'react-native': 'react-native',
            'expo': 'react-native',
            'next': 'nextjs',
            'vue': 'vue',
            'nuxt': 'nuxt',
            'svelte': 'svelte',
            '@angular/core': 'angular',
            'express': 'express',
            '@nestjs/core': 'nestjs',
            'fastify': 'fastify',
            'pg': 'postgres',
            'postgres': 'postgres',
            'mysql2': 'mysql',
            'better-sqlite3': 'sqlite',
            'mongoose': 'mongodb',
            'mongodb': 'mongodb',
            'redis': 'redis',
            'ioredis': 'redis',
            'vite': 'vite',
            'tailwindcss': 'tailwind',
            'prisma': 'prisma',
            '@prisma/client': 'prisma',
            '@tanstack/react-query': 'tanstack-query',
            '@chakra-ui/react': 'chakra',
        },
        'python': {
            'django': 'django',
            'fastapi': 'fastapi',
            'flask': 'flask',
            'psycopg': 'postgres',
            'psycopg2': 'postgres',
            'psycopg2-binary': 'postgres',
            'asyncpg': 'postgres',
            'mysqlclient': 'mysql',
            'pymongo': 'mongodb',
            'redis': 'redis',
            'sqlalchemy': 'sqlalchemy',
            'celery': 'celery',
        },
        'jvm': {
            'org.springframework.boot': 'spring',
            'spring-boot-starter': 'spring',
            'org.jetbrains.kotlin': 'kotlin',
            'postgresql': 'postgres',
            'mysql-connector-j': 'mysql',
            'spring-boot-starter-data-redis': 'redis',
            'spring-boot-starter-data-mongodb': 'mongodb',
        },
        'go': {
            'github.com/gin-gonic/gin': 'gin',
            'github.com/lib/pq': 'postgres',
            'github.com/jackc/pgx': 'postgres',
            'github.com/redis/go-redis': 'redis',
        },
        'ruby': {'rails': 'rails', 'pg': 'postgres', 'redis': 'redis'},
        'composer': {'laravel/framework': 'laravel'},
        'pub': {'flutter': 'flutter'},
    }

    @classmethod
    def tech(cls, key: str) -> Tech | None:
        known = cls.TECH.get(key)
        return Tech(key, *known) if known else None

    @classmethod
    def ordered(cls, keys: set[str]) -> list[Tech]:
        """The known ones among `keys`, by kind and then as listed above."""
        listed = list(cls.TECH)
        techs = [tech for key in keys if (tech := cls.tech(key))]
        return sorted(techs, key=lambda t: (cls.KIND_ORDER.index(t.kind), listed.index(t.key)))
